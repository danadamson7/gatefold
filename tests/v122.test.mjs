// Gatefold 1.2.2 — Light-mode album contrast and missing-lyrics browser fallback.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const themes = read('src/renderer/themes.css');
const album = read('src/renderer/js/views/album.js');
const nowPlaying = read('src/renderer/js/views/nowplaying.js');
const preload = read('src/preload.cjs');
const main = read('src/main.mjs');
const app = read('src/renderer/js/app.js');
const ui = read('src/renderer/js/ui.js');

test('Light mode Artists selected album song number, title and length have bright colors', () => {
  const selectors = ['.trow .tt', '.trow .d', '.trow .n'];
  const scope = ':root[data-theme="light"] #page-artists .artist-album-view ';
  for (const selector of selectors)
    assert.ok(themes.includes(scope + selector), 'Missing scoped bright style for ' + selector);
  assert.match(themes, /#page-artists \.artist-album-view \.trow \.n\s*\{[^}]*color:\s*#f9f6f0/);
  assert.match(themes, /#page-artists \.artist-album-view \.trow \.tt/);
  assert.match(themes, /#page-artists \.artist-album-view \.trow \.d/);
  assert.match(themes, /text-shadow:\s*0 1px 3px #08070c/);
  assert.match(themes, /:root\[data-theme="light"\] #page-artists \.artist-album-view \.av-sub/);
  assert.match(themes, /:root\[data-theme="light"\] #page-artists \.artist-album-view \.av-main/);
  assert.match(album, /el\.style\.setProperty\('--tint-a'/);
  // Do not recolor dark/purple themes or the light-mode Artists sidebar.
  assert.doesNotMatch(themes.slice(themes.indexOf('/* v1.2.2:')), /data-theme="dark"|data-theme="purple-haze"/);
});

test('Lyrics lookup appears only in the no-lyrics branch and does not mutate lyrics', () => {
  const missingBranch = nowPlaying.indexOf('No lyrics for this song.');
  const syncedBranch = nowPlaying.indexOf('if (lyrics?.synced)');
  const plainBranch = nowPlaying.indexOf('else if (lyrics?.text)');
  const lookup = nowPlaying.indexOf('data-act="search-azlyrics"');
  assert.ok(syncedBranch > 0 && plainBranch > syncedBranch);
  assert.ok(lookup > missingBranch && missingBranch > plainBranch);
  assert.equal(nowPlaying.match(/data-act="search-azlyrics"/g)?.length, 1);
  assert.match(nowPlaying, /const ov = S\.user\.overrides\[t\.id\]\?\.lyrics/);
  assert.match(nowPlaying, /lyrics = ov != null \? \{ text: ov \} : await window\.gf\.lyrics\(t\.id\)/);
  assert.match(nowPlaying, /if \(lyrics\?\.synced\) \{/);
  assert.match(nowPlaying, /else if \(lyrics\?\.text\) \{/);
  assert.doesNotMatch(nowPlaying, /updateOverrides\(|saveUser\(|fetch\(/);
  assert.match(ui, /if \(f\.lyrics\.value !== lyricsText\) fields\.lyrics = f\.lyrics\.value/);
});

test('AZLyrics search uses an external browser, not scraping or metadata overwrites', () => {
  assert.match(preload, /searchAzlyrics: \(id\) => ipcRenderer\.invoke\('lyrics:search-azlyrics', id\)/);
  assert.match(app, /'search-azlyrics': async \(d\) =>/);
  assert.match(app, /await window\.gf\.searchAzlyrics\(d\.tid\)/);
  const route = main.split("ipcMain.handle('lyrics:search-azlyrics'")[1]?.split("ipcMain.handle('media:prepare'")[0];
  assert.ok(route, 'Search IPC route exists');
  assert.match(route, /const t = typeof id === 'string' \? lib\.track\(id\) : null/);
  assert.match(route, /site:azlyrics\.com\/lyrics\//);
  assert.match(route, /new URLSearchParams\(\{ q:/);
  assert.match(route, /await shell\.openExternal\('https:\/\/www\.google\.com\/search\?'/);
  assert.doesNotMatch(route, /fetch\(|request\(|readFile|writeFile|saveUser/);
  const tags = main.split("ipcMain.handle('lyrics:get'")[1]?.split("ipcMain.handle('lyrics:search-azlyrics'")[0];
  assert.ok(tags);
  assert.match(tags, /if \(t\.lrc\)/);
  assert.match(tags, /if \(t\.lyricsSync\?\.length\)/);
  assert.match(tags, /if \(t\.lyrics\)/);
});

test('1.2.2 version and Windows installer names are synchronized', () => {
  const pkg = JSON.parse(read('package.json'));
  const lock = JSON.parse(read('package-lock.json'));
  assert.equal(pkg.version, '1.2.2');
  assert.equal(lock.version, '1.2.2');
  assert.equal(lock.packages[''].version, '1.2.2');
  assert.match(read('BUILD_WINDOWS_INSTALLER.cmd'), /Gatefold-Setup-1\.2\.2\.exe/);
  assert.match(read('scripts/Build-Windows.ps1'), /Gatefold-Setup-1\.2\.2\.exe/);
  assert.match(read('src/renderer/js/transfer.js'), /appVersion: '1\.2\.2'/);
});
