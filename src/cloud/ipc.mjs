import { clipboard, dialog, ipcMain, safeStorage, shell } from 'electron';
import { readFile, stat } from 'node:fs/promises';
import { browserLogin, CloudError, desktopClient, readable, renew, signIn, vault } from './auth.mjs';
import { indexLibrary, syncStats } from './stats.mjs';

const guide = 'https://github.com/danadamson7/gatefold/blob/main/GOOGLE-SYNC.md';

export function registerCloud({ dir, library, window, readUser }) {
  const storage = vault(dir, safeStorage);
  const cache = new Map();
  let auth, current, indexed, index;
  function route(name, run) {
    ipcMain.handle('cloud:' + name, async (e, value) => {
      if (e.sender !== window()?.webContents || !e.senderFrame ||
          e.senderFrame !== e.sender.mainFrame || e.senderFrame.url !== 'gf://app/index.html') {
        return { error: 'Only the Gatefold window can use account controls.' };
      }
      if (name === 'cancel') { current?.abort(); return {}; }
      if (current) return { error: 'An account operation is still running.' };
      current = new AbortController();
      try { return await run(value, current.signal); }
      catch (e) { return { error: readable(e) }; }
      finally { current = null; }
    });
  }
  const status = () => ({ account: auth ? {
    email: auth.email, project: auth.project, owner: auth.owner,
  } : null });
  route('status', async () => {
    try { auth ??= await storage.load(); }
    catch { return { locked: true, error: 'Could not unlock the saved session. Unlock your keyring or sign out.' }; }
    return status();
  });
  route('guide', async () => { await shell.openExternal(guide); return {}; });
  route('sign-in', async (key, signal) => {
    if (auth) throw new CloudError('Sign out first.');
    await storage.check();
    const r = await dialog.showOpenDialog(window(), {
      title: 'Choose Google Desktop OAuth client JSON',
      properties: ['openFile'], filters: [{ name: 'OAuth client (JSON)', extensions: ['json'] }],
    });
    if (r.canceled) return status();
    const file = r.filePaths[0];
    if ((await stat(file)).size > 65536) throw new CloudError('Choose a Desktop OAuth client JSON file.');
    const client = desktopClient(await readFile(file, 'utf8'), key);
    const grant = await browserLogin(client.clientId, url => shell.openExternal(url), signal);
    const next = await signIn(client, grant, signal);
    signal.throwIfAborted();
    await storage.save(next);
    auth = next;
    cache.clear();
    return status();
  });
  route('rules', async () => {
    if (!auth || !/^[a-zA-Z0-9_-]{1,128}$/.test(auth.uid)) throw new CloudError('Please sign in first.');
    const rules = await readFile(new URL('./firestore.rules', import.meta.url), 'utf8');
    clipboard.writeText(rules.replace('GATEFOLD_OWNER_UID', auth.uid));
    return {};
  });
  route('sign-out', async () => {
    auth = null;
    cache.clear();
    try { await storage.clear(); }
    catch { return { locked: true, error: 'Could not remove the saved session. Please retry sign-out.' }; }
    return status();
  });
  route('sync', async (owner, signal) => {
    const user = readUser();
    const link = user?.cloud;
    if (!auth || !link?.enabled || !owner || owner !== auth.owner || link.owner !== owner) {
      throw new CloudError('Enable sync for the signed-in account first.');
    }
    if (!auth.token || Date.now() + 120000 >= auth.expires) {
      const refreshed = await renew(auth, signal);
      await storage.save(refreshed);
      auth = refreshed;
    }
    if (indexed !== library.byId) {
      index = indexLibrary(library.byId);
      indexed = library.byId;
    }
    return syncStats(auth, {
      owner, device: link.device, ticks: link.ticks, stats: user.stats,
      playlists: user.playlists.map(p => p.id),
    }, index, cache, signal);
  });
}
