// Only the desktop main process handles OAuth codes, credentials and Firebase tokens.
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const random = () => randomBytes(32).toString('base64url');
export class CloudError extends Error {}
export const readable = e => e instanceof CloudError ? e.message : 'Sync unavailable. Check your connection and try again.';

export function desktopClient(json, key) {
  let client;
  try { client = JSON.parse(json).installed; } catch {}
  if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(client?.project_id || '') ||
      !/^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(client?.client_id || '') ||
      (client.client_secret != null && !/^[\w-]{1,256}$/.test(client.client_secret))) {
    throw new CloudError('Choose the downloaded Desktop app OAuth client JSON from Google Auth Platform.');
  }
  if (!/^AIza[\w-]{35}$/.test(key)) throw new CloudError('Paste the Web API key from your Firebase project settings.');
  // Never use URLs supplied by a file.
  return { project: client.project_id, clientId: client.client_id, secret: client.client_secret, key };
}

export function checkCallback(host, url, expected, state) {
  if (host !== expected || !url.startsWith('/?')) return null;
  const q = new URLSearchParams(url.slice(2));
  if (q.get('state') !== state || q.getAll('state').length !== 1) return null;
  if (q.has('error')) return { denied: true };
  return q.get('code') && q.getAll('code').length === 1 ? { code: q.get('code') } : null;
}

export function authorization(clientId, redirect, state, verifier) {
  const query = new URLSearchParams({
    client_id: clientId, redirect_uri: redirect, response_type: 'code',
    scope: 'openid email profile', state, prompt: 'select_account', access_type: 'online',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
  });
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + query;
}

// Desktop loopback, random private port. The renderer never receives the browser callback.
export function browserLogin(clientId, open, signal) {
  return new Promise((resolve, reject) => {
    const state = random(), verifier = random();
    let host, redirect, done = false;
    const finish = (error, code) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      server.close();
      if (error) reject(new CloudError(error));
      else resolve({ code, verifier, redirect });
    };
    const cancel = () => finish('Google sign-in canceled.');
    const server = createServer({ requestTimeout: 10000, headersTimeout: 10000 }, (req, res) => {
      const result = !done && req.method === 'GET' && checkCallback(req.headers.host, req.url, host, state);
      res.writeHead(result ? 200 : 400, {
        'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store',
        'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
        'Referrer-Policy': 'no-referrer', Connection: 'close',
      });
      if (!result) return res.end('Invalid callback. Return to Gatefold.');
      res.end('You can close this tab and return to Gatefold to check the sign-in result.');
      if (result.denied) cancel();
      else finish(null, result.code);
    });
    const timer = setTimeout(() => finish('Google sign-in timed out. Please try again.'), 180000);
    signal.addEventListener('abort', cancel, { once: true });
    server.on('error', () => finish('Cannot open the local sign-in callback. Check local network permissions.'));
    server.listen(0, '127.0.0.1', async () => {
      if (done || signal.aborted) { server.close(); cancel(); return; }
      host = '127.0.0.1:' + server.address().port;
      redirect = 'http://' + host + '/';
      try { await open(authorization(clientId, redirect, state, verifier)); }
      catch { finish('Could not launch your default browser.'); }
    });
  });
}

export async function request(url, options, signal, transport = fetch) {
  const response = await transport(url, {
    ...options, redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
  });
  let data;
  try { data = await response.json(); } catch {}
  if (!response.ok) {
    const status = data?.error?.status;
    const message = data?.error?.message || data?.error;
    let hint = 'Check the project, Desktop OAuth client and Firebase Web API key.';
    if (response.status === 429) hint = 'Google quota reached. Sync will retry later.';
    else if (url.includes('firestore.googleapis.com')) {
      if (response.status === 403) hint = 'Firestore denied access. Publish the copied rules in the matching project.';
      else if (response.status === 404) hint = 'Check that the default Firestore database exists.';
      else if (response.status === 401) hint = 'Session expired. Sign out and sign in again.';
      else hint = 'Firestore could not complete sync. Please retry.';
    } else if (url.includes('securetoken.googleapis.com')) hint = 'Session expired. Sign out and sign in again.';
    else if (message === 'OPERATION_NOT_ALLOWED' || message === 'CONFIGURATION_NOT_FOUND') {
      hint = 'Enable Google under Firebase Authentication → Sign-in method.';
    } else if (message === 'invalid_grant') hint = 'Google sign-in expired. Please try again.';
    // Do not include remote messages, URLs, OAuth codes or keys in errors or logs.
    const error = new CloudError(hint);
    error.conflict = ['ABORTED', 'FAILED_PRECONDITION', 'ALREADY_EXISTS'].includes(status);
    throw error;
  }
  if (!data || typeof data !== 'object') throw new CloudError('Google returned an unreadable response. Please retry.');
  return data;
}

const form = fields => ({ method: 'POST', body: new URLSearchParams(fields) });

// Tokens here are accepted ONLY directly from Google's TLS endpoints. Check project and
// account consistency locally as well. Firebase verifies the credentials and Firestore
// verifies the ID token and applies the owner's rules on every read and write.
function session(project, key, uid, token, refresh) {
  let claims;
  try { claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()); } catch {}
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid || '') || claims?.sub !== uid ||
      claims.aud !== project || claims.iss !== 'https://securetoken.google.com/' + project ||
      claims.firebase?.sign_in_provider !== 'google.com' || !claims.email_verified ||
      typeof claims.email !== 'string' || !Number.isFinite(claims.exp) || !refresh) {
    throw new CloudError('Google sign-in did not match this Firebase project. Check the project and Google provider.');
  }
  const owner = createHash('sha256').update(project + '/' + uid).digest('hex');
  return { project, key, uid, owner, email: claims.email, token, refresh, expires: claims.exp * 1000 };
}

export async function signIn(client, grant, signal, transport) {
  const { clientId, secret, key, project } = client;
  const result = await request('https://oauth2.googleapis.com/token', form({
    client_id: clientId, ...(secret ? { client_secret: secret } : {}),
    code: grant.code, code_verifier: grant.verifier, redirect_uri: grant.redirect,
    grant_type: 'authorization_code',
  }), signal, transport);
  if (!result.id_token) throw new CloudError('Google did not return an ID token. Check the OAuth client.');
  const auth = await request('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=' + key, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requestUri: grant.redirect, returnSecureToken: true,
      postBody: new URLSearchParams({ id_token: result.id_token, providerId: 'google.com' }).toString(),
    }),
  }, signal, transport);
  return session(project, key, auth.localId, auth.idToken, auth.refreshToken);
}

export async function renew(auth, signal, transport) {
  const result = await request('https://securetoken.googleapis.com/v1/token?key=' + auth.key,
    form({ grant_type: 'refresh_token', refresh_token: auth.refresh }), signal, transport);
  if (result.user_id !== auth.uid) throw new CloudError('Account changed. Please sign in again.');
  return session(auth.project, auth.key, auth.uid, result.id_token, result.refresh_token || auth.refresh);
}

export function vault(dir, safeStorage) {
  const file = join(dir, 'google-session.bin');
  const check = async () => {
    if (!await safeStorage.isAsyncEncryptionAvailable() ||
        (process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text')) {
      throw new CloudError('Secure credential storage is unavailable. Unlock your operating system keyring and retry.');
    }
  };
  return {
    check,
    async load() {
      const bytes = await readFile(file).catch(e => { if (e.code !== 'ENOENT') throw e; });
      if (!bytes) return null;
      await check();
      return JSON.parse((await safeStorage.decryptStringAsync(bytes)).result);
    },
    async save(auth) {
      await check();
      const { key, uid, project, refresh, owner, email } = auth;
      const buffer = await safeStorage.encryptStringAsync(JSON.stringify({ key, uid, project, refresh, owner, email }));
      await writeFile(file + '.tmp', buffer, { mode: 0o600 });
      await rename(file + '.tmp', file);
    },
    async clear() {
      await rm(file, { force: true });
      await rm(file + '.tmp', { force: true });
    },
  };
}
