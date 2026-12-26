import { S, saveUser } from './store.js';
import { esc, emit, on } from './util.js';

let account, locked, busy, notice = '', timer, confirm, pending;
const active = () => account && S.user.cloud?.owner === account.owner && S.user.cloud.enabled;
function schedule(delay) {
  clearTimeout(timer);
  if (active()) timer = setTimeout(sync, delay);
}

export function pauseSync() {
  clearTimeout(timer);
  if (S.user.cloud) S.user.cloud.enabled = false;
  if (busy === 'sync') window.gf.cloud.cancel();
  saveUser();
  draw();
}

export function applyTotals(user, updates) {
  let changed = false;
  for (const kind of ['tracks', 'playlists']) {
    for (const [id, remote] of Object.entries(updates[kind])) {
      const ticks = user.cloud.ticks[kind];
      // A play may have completed while Firestore was processing the request.
      const extra = Math.max(0, (ticks[id] || 0) - remote.ticks);
      const current = user.stats[kind][id] ||= { n: 0, last: 0 };
      current.n = Math.max(current.n, remote.n + extra);
      current.last = Math.max(current.last, remote.last);
      ticks[id] = remote.ticks + extra;
      changed = true;
    }
  }
  return changed;
}

async function sync() {
  if (!active()) return;
  if (busy) { pending = true; return; }
  const link = S.user.cloud;
  busy = 'sync';
  notice = '';
  draw();
  try {
    if (!await saveUser.flush()) { notice = 'Could not save local counts. Check disk space.'; return; }
    if (!active()) return;
    const result = await window.gf.cloud.sync(link.owner);
    if (!active() || link !== S.user.cloud) return;
    if (result.error) { notice = result.error; return; }
    const changed = applyTotals(S.user, result.updates);
    link.last = Date.now();
    link.summary = result.matched + ' songs with history' +
      (result.skipped ? ' · ' + result.skipped + ' ambiguous tracks skipped' : '');
    if (!await saveUser.flush()) notice = 'Could not save the merged counts locally. Check disk space.';
    if (changed) emit('cloudStats');
  } catch { notice = 'Sync unavailable. Local playback still works.'; }
  finally {
    busy = null;
    schedule(pending ? 5000 : notice ? 300000 : 900000);
    pending = false;
    draw();
  }
}

async function action(name, key) {
  if (busy) return;
  if (name === 'pause') return pauseSync();
  if (name === 'sync') return sync();
  if (name === 'enable') {
    const previous = S.user.cloud;
    if (previous && previous.owner !== account.owner) {
      notice = 'This library is linked to another Google account or Firebase project. Sign back in to that account.';
      return draw();
    }
    if (!await confirm('Enable listening sync?', 'Merge local play counts and dates with ' + account.email +
      ' in ' + account.project + '? Higher historical totals win. Cloud counts can restore local resets.', 'Enable sync')) return;
    S.user.cloud ||= { owner: account.owner, device: crypto.randomUUID().replaceAll('-', ''),
      ticks: { tracks: {}, playlists: {} } };
    S.user.cloud.enabled = true;
    return sync();
  }
  if (name === 'signIn' && !/^AIza[\w-]{35}$/.test(key)) {
    notice = 'Enter the Firebase Web API key first.';
    return draw();
  }
  busy = name;
  notice = '';
  draw();
  try {
    if (name === 'signOut') { pauseSync(); await saveUser.flush(); }
    const result = await window.gf.cloud[name](key);
    if ('account' in result || result.locked) {
      account = result.account;
      locked = result.locked;
    }
    if (result.error) notice = result.error;
    else if (name === 'copyRules') notice = 'Rules copied. Publish them in your dedicated Firestore database before enabling sync.';
  } catch { notice = 'Could not complete this account action.'; }
  finally {
    busy = null;
    draw();
    if (pending || name === 'status') schedule(1500);
    pending = false;
  }
}

export function draw(confirmBox) {
  if (confirmBox) confirm = confirmBox;
  const section = document.querySelector('#google-sync');
  if (!section) return;
  const link = S.user.cloud;
  const button = (name, label, primary = false) =>
    '<button class="btn ' + (primary ? 'primary' : 'ghost') + '" data-cloud="' + name + '">' + label + '</button>';
  const enabled = active();
  const signed = account ? '<p><b>' + esc(account.email) + '</b> · ' + esc(account.project) + '</p>' : '';
  const last = account && link?.owner === account.owner && link.last ?
    '<p>Last sync · ' + esc(new Date(link.last).toLocaleString()) + '<br>' + esc(link.summary) + '</p>' : '';
  let controls;
  if (busy) controls = busy === 'signIn' ? 'Choose the Desktop client JSON and finish in your browser.' :
    busy === 'sync' ? 'Syncing listening statistics…' : 'Please wait…';
  else if (account) controls = (enabled ? button('sync', 'Sync now', true) + button('pause', 'Pause') :
    button('copyRules', 'Copy Firestore rules') + button('enable', 'Enable sync', true)) + button('signOut', 'Sign out');
  else controls = locked ? button('signOut', 'Sign out') :
    '<label>Firebase Web API key<input type="password" autocomplete="off" placeholder="Paste key from your project" data-key></label>' +
    button('signIn', 'Sign in with Google', true);
  section.innerHTML = '<h3>Google account &amp; sync</h3>' + signed +
    '<p>Optional Firebase sync for play counts and last-played dates. Music, lyrics and playlists stay on this PC.</p>' +
    (account && !enabled ? '<p>Sync is off. Publish the rules for this account before enabling.</p>' : '') +
    last + '<div class="row">' + controls +
    (busy ? (['signIn','sync'].includes(busy) ? button('cancel','Cancel') : '') : button('guide','Setup guide')) +
    '</div><p role="status">' + esc(notice) + '</p>';
  section.onclick = e => {
    const name = e.target.closest('[data-cloud]')?.dataset.cloud;
    if (name === 'cancel') return window.gf.cloud.cancel();
    if (name) action(name, section.querySelector('[data-key]')?.value.trim());
  };
}

export function startCloud() {
  on('stats', () => schedule(5000));
  on('library', () => schedule(5000));
  window.addEventListener('online', () => schedule(1500));
  action('status');
}
