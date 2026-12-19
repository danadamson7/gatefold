// Gatefold 1.2.1 — Explore settings line breaks and persistent themes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const ui = read('src/renderer/js/ui.js');
const store = read('src/renderer/js/store.js');
const app = read('src/renderer/js/app.js');
const baseCSS = read('src/renderer/styles.css');
const themeCSS = read('src/renderer/themes.css');
const html = read('src/renderer/index.html');
const exploreCSS = ui.split('<section class="explore-settings"><h3>Explore</h3>')[1]?.split('</section>')[0];
const { THEMES, applyTheme, normalizeTheme } =
  await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(read('src/renderer/js/theme.js')));

test('Explore settings are three independent full-width rows without unwanted parentheses', () => {
  assert.ok(exploreCSS);
  assert.equal((exploreCSS.match(/class="inline explore-setting-row"/g) || []).length, 3);
  assert.match(exploreCSS, /An album counts as a <b>forgotten listen<\/b> after <input[^>]*data-forgot[^>]*> days<\/label>/);
  assert.match(exploreCSS, /Albums most played <input[^>]*data-most-played-limit[^>]*><\/label>/);
  assert.match(exploreCSS, /Top Artists displayed <input[^>]*data-top-artists-limit[^>]*><\/label>/);
  assert.doesNotMatch(exploreCSS, /most played \(|displayed \(|without a play/);
  assert.match(themeCSS, /\.drawer \.explore-settings \.explore-setting-row\s*\{[^}]*display: block;[^}]*width: 100%/);
});

test('Explore analytics input keys and settings backend are unchanged', () => {
  assert.match(exploreCSS, /min="7" max="3650" data-forgot/);
  assert.match(exploreCSS, /min="1" max="500" step="1" data-most-played-limit/);
  assert.match(exploreCSS, /min="1" max="250" step="1" data-top-artists-limit/);
  assert.match(ui, /s\.forgottenDays = Math\.max\(7, \+e\.target\.value \|\| 60\)/);
  assert.match(ui, /\['\[data-most-played-limit\]', 'mostPlayedLimit', 50, 500\]/);
  assert.match(ui, /\['\[data-top-artists-limit\]', 'topArtistsLimit', 25, 250\]/);
  const explore = read('src/renderer/js/views/explore.js');
  assert.match(explore, /albumListeningSeconds\(x\.a\)/);
  assert.match(explore, /listenedSeconds: artist\.albums\.reduce/);
});

test('theme whitelist accepts only Dark, Light and Purple Haze', () => {
  assert.deepEqual(THEMES.map(theme => theme.id), ['dark', 'light', 'purple-haze']);
  assert.equal(normalizeTheme('dark'), 'dark');
  assert.equal(normalizeTheme('light'), 'light');
  assert.equal(normalizeTheme('purple-haze'), 'purple-haze');
  assert.equal(normalizeTheme('invalid'), 'dark');
  assert.equal(normalizeTheme(null), 'dark');
  const root = { dataset: { test: 'keep' } };
  assert.equal(applyTheme('purple-haze', root), 'purple-haze');
  assert.equal(root.dataset.theme, 'purple-haze');
  assert.equal(root.dataset.test, 'keep');
  assert.equal(applyTheme('light', root), 'light');
  assert.equal(root.dataset.theme, 'light');
  assert.equal(applyTheme('missing', root), 'dark');
  assert.equal(root.dataset.theme, 'dark');
});

test('theme picker is accessible, saved on selection and restored on boot', () => {
  assert.match(store, /theme: 'dark'/);
  assert.match(app, /await loadUser\(\);\s*applyTheme\(S\.user\.settings\.theme\)/);
  assert.match(ui, /<section class="appearance-settings"><h3>Appearance<\/h3>/);
  assert.match(ui, /<fieldset class="theme-options" aria-label="Color theme">/);
  assert.match(ui, /name="gatefold-theme" data-theme-choice/);
  assert.match(ui, /normalizeTheme\(s\.theme\) === value/);
  assert.match(ui, /s\.theme = applyTheme\(input\.value\);\s*saveUser\(\)/);
  assert.ok(html.indexOf('href="styles.css"') < html.indexOf('href="themes.css"'));
  assert.match(themeCSS, /\.drawer \.theme-choice:has\(input:focus-visible\)/);
  assert.match(themeCSS, /\.drawer \.theme-choice:has\(input:checked\)/);
});

test('light and purple themes restyle complete surfaces without changing square art fit', () => {
  assert.match(themeCSS, /:root\[data-theme="light"\]\s*\{[^}]*color-scheme: light;/);
  assert.match(themeCSS, /:root\[data-theme="purple-haze"\]\s*\{[^}]*color-scheme: dark;/);
  assert.match(themeCSS, /--gold: #ff58d5/); // neon pink accent
  assert.match(themeCSS, /--bg: #f5f2ed/);
  for (const panel of ['#topbar', '#playerbar', '.drawer', '.modal', '.xcol',
    '.pl-view', '.side-item.on', '#page-artists .artist-return-rail', '.album-view']) {
    assert.ok(themeCSS.includes(panel), 'theme must cover ' + panel);
  }
  assert.match(baseCSS, /\.art \{[^}]*object-fit: contain;[^}]*background: #000/);
  assert.match(baseCSS, /\.art\.mosaic img \{[^}]*object-fit: contain/);
  assert.doesNotMatch(themeCSS, /\.art\s*\{[^}]*background: /);
});

test('version 1.2.1 matches package metadata, installer and source export', () => {
  const pkg = JSON.parse(read('package.json'));
  const lock = JSON.parse(read('package-lock.json'));
  assert.equal(pkg.version, '1.2.1');
  assert.equal(lock.version, '1.2.1');
  assert.equal(lock.packages[''].version, '1.2.1');
  assert.match(read('BUILD_WINDOWS_INSTALLER.cmd'), /Gatefold-Setup-1\.2\.1\.exe/);
  assert.match(read('scripts/Build-Windows.ps1'), /Gatefold-Setup-1\.2\.1\.exe/);
  assert.match(read('src/renderer/js/transfer.js'), /appVersion: '1\.2\.1'/);
});
