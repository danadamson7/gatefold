import { createHash } from 'node:crypto';
import { CloudError, request } from './auth.mjs';

const maxSize = 850000;
const number = n => Number.isSafeInteger(n) && n >= 0;
const deviceId = s => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s);
const hash = value => createHash('sha256').update(value).digest('hex');
const normalize = v => String(v || '').normalize('NFC').trim().toLowerCase();
const invalid = () => new CloudError('Unrecognized listening data. Sync stopped without replacing it.');

// The desktop ID depends on a local path. Instead match on the original recording
// details, before Gatefold overrides. Never match ambiguous copies by guesswork.
export function recordingId(t) {
  return 't' + hash(JSON.stringify([
    normalize(t.artist), normalize(t.albumArtistTag), normalize(t.album || t.albumTitle),
    normalize(t.title), t.disc || t.discN || 1, t.track || 0, Math.round(t.duration || 0),
  ]));
}

export function indexLibrary(byId) {
  const tracks = new Map();
  let skipped = 0;
  for (const t of Object.values(byId)) {
    const key = recordingId(t);
    if (tracks.has(key)) {
      skipped += tracks.get(key) === null ? 1 : 2;
      tracks.set(key, null);
    } else tracks.set(key, t.id);
  }
  return { tracks, skipped };
}

function validRow(row) {
  return row && number(row.base) && number(row.last) && row.last <= 8640000000000000 &&
    row.devices && typeof row.devices === 'object' && !Array.isArray(row.devices) &&
    Object.entries(row.devices).every(([k, v]) => deviceId(k) && number(v)) &&
    Object.keys(row).length === 3;
}

// Historical counts are a shared floor. Only plays since opt-in have device
// counters. Taking the maximum for each counter makes retries idempotent, even
// when a commit succeeded but its response never reached this computer.
export function mergeRow(row, local, device, ticks) {
  row ??= { base: 0, last: 0, devices: {} };
  const { n = 0, last = 0 } = local ?? {};
  if (!validRow(row) || !number(n) || !number(last) || last > 8640000000000000 ||
      !deviceId(device) || !number(ticks)) throw invalid();
  const own = Math.max(ticks, row.devices[device] || 0);
  const devices = { ...row.devices };
  if (own) devices[device] = own;
  const delta = Object.values(devices).reduce((a, b) => a + b, 0);
  const base = Math.max(row.base, n - delta);
  if (!number(base + delta)) throw invalid();
  const newest = Math.max(last, row.last);
  return {
    row: { base, last: newest, devices },
    total: { n: base + delta, last: newest, ticks: own },
    changed: base !== row.base || newest !== row.last || own !== (row.devices[device] || 0),
  };
}

function decode(doc, bucket) {
  let rows;
  try { rows = JSON.parse(doc.fields.payload.stringValue); } catch { throw invalid(); }
  if (doc.fields.schema?.integerValue !== '1' || !rows || Array.isArray(rows) || typeof rows !== 'object' ||
      Object.keys(doc.fields).length !== 2 || !doc.updateTime) throw invalid();
  for (const [key, row] of Object.entries(rows)) {
    if (!/^[tp][0-9a-f]{64}$/.test(key) || key[1] !== bucket || !validRow(row)) throw invalid();
  }
  return { time: doc.updateTime, rows };
}

const api = 'https://firestore.googleapis.com/v1/';

// Sixteen buckets bound per-sync document reads even for a large library.
// Ask for metadata only on later polls, fetching a bucket again if its version changed.
async function fetchBuckets(path, cache, send) {
  const buckets = new Map();
  const params = new URLSearchParams({ pageSize: '16' });
  if (cache.size) params.set('mask.fieldPaths', 'schema');
  let page = 0;
  do {
    if (++page > 17) throw invalid();
    const list = await send(api + path + '?' + params);
    if (list.documents !== undefined && !Array.isArray(list.documents)) throw invalid();
    for (const doc of list.documents || []) {
      const bucket = doc.name?.slice(-1);
      if (!/^[0-9a-f]$/.test(bucket) || doc.name !== path + '/b' + bucket ||
          !doc.updateTime || buckets.has(bucket)) throw invalid();
      let value = cache.get(bucket);
      if (value?.time !== doc.updateTime) {
        const full = cache.size ? await send(api + doc.name) : doc;
        if (full.name !== doc.name) throw invalid();
        value = decode(full, bucket);
      }
      buckets.set(bucket, value);
    }
    if (!list.nextPageToken) break;
    params.set('pageToken', list.nextPageToken);
  } while (true);
  return buckets;
}

function prepare(input, index, buckets) {
  const { device, stats, ticks, playlists } = input;
  if (!deviceId(device) || !Array.isArray(playlists)) throw invalid();
  const updates = { tracks: {}, playlists: {} };
  const dirty = new Map();
  let matched = 0;
  function apply(kind, key, id) {
    const bucket = key[1];
    const rows = buckets.get(bucket)?.rows;
    const row = rows?.[key];
    const local = stats[kind]?.[id];
    const count = ticks[kind]?.[id] ?? 0;
    if (!row && !local?.n && !local?.last && !count) return;
    const result = mergeRow(row, local, device, count);
    if (result.changed) {
      if (!dirty.has(bucket)) dirty.set(bucket, { ...rows });
      dirty.get(bucket)[key] = result.row;
    }
    if (result.total.n !== (local?.n || 0) || result.total.last !== (local?.last || 0) ||
        result.total.ticks !== count) updates[kind][id] = result.total;
    if (kind === 'tracks') matched++;
  }
  for (const [key, id] of index.tracks) if (id !== null) apply('tracks', key, id);
  for (const id of playlists) {
    if (typeof id !== 'string' || !/^[a-z0-9]{1,64}$/.test(id) || Object.hasOwn(Object.prototype, id)) continue;
    apply('playlists', 'p' + hash(id), id);
  }
  return { dirty, updates, matched };
}

export async function syncStats(auth, input, index, cache, signal, transport) {
  if (!auth || input.owner !== auth.owner) throw new CloudError('Sign in to the linked account before syncing.');
  const database = 'projects/' + auth.project + '/databases/(default)/documents';
  const path = database + '/users/' + auth.uid + '/gatefoldStats';
  const send = (url, body) => request(url, {
    headers: { Authorization: 'Bearer ' + auth.token, 'Content-Type': 'application/json' },
    ...(body ? { method: 'POST', body } : {}),
  }, signal, transport);

  for (let attempt = 0; attempt < 3; attempt++) {
    const buckets = await fetchBuckets(path, cache, send);
    const { dirty, updates, matched } = prepare(input, index, buckets);
    const writes = [];
    for (const [bucket, rows] of dirty) {
      const previous = buckets.get(bucket);
      const payload = JSON.stringify(rows);
      if (Buffer.byteLength(payload) > maxSize) throw new CloudError('Sync data exceeds the bucket size limit.');
      writes.push({
        update: { name: path + '/b' + bucket, fields: {
          schema: { integerValue: '1' }, payload: { stringValue: payload },
        } },
        currentDocument: previous ? { updateTime: previous.time } : { exists: false },
      });
    }
    if (writes.length) {
      const body = JSON.stringify({ writes });
      if (Buffer.byteLength(body) > 9_000_000) throw new CloudError('Sync exceeds the Firestore commit limit.');
      try {
        const result = await send(api + database + ':commit', body);
        if (result.writeResults?.length !== writes.length) throw invalid();
        let i = 0;
        for (const [bucket, rows] of dirty) {
          const time = result.writeResults[i++].updateTime;
          if (!time) throw invalid();
          buckets.set(bucket, { time, rows });
        }
      } catch (error) {
        if (error.conflict) continue; // Another device wrote first. Re-read before merging again.
        throw error;
      }
    }
    cache.clear();
    for (const [k, value] of buckets) cache.set(k, value);
    return { updates, matched, skipped: index.skipped };
  }
  throw new CloudError('Another device is updating statistics. Please retry shortly.');
}
