> **Gatefold v1.2.2:** Improves selected-album track-title, track-number and duration readability in Light mode when the cover art makes the background dark. Songs without embedded or .lrc lyrics now offer an AZLyrics browser lookup; no automated scraping or changes to existing lyrics.

# Gatefold

An album-first music player for Windows and Linux. Gatefold is built around albums rather than single songs: big cover art, track lists grouped by disc, and quick ways to rediscover albums you haven't played in a while.

---

## What's new in 1.2.2

- **Artists → selected album, Light mode:** Keep song track numbers, titles and durations near-white on the dark, album-tinted detail canvas. Also brighten album heading and secondary credit text for legibility. Dark and Purple Haze modes and the light sidebar retain their existing palettes.
- **Now Playing → missing lyrics:** Show **Search AZLyrics** alongside the existing **Add lyrics** option, only after Gatefold finds no saved lyrics override, no embedded lyric tag, and no adjacent `.lrc` lyrics file. Search opens in the default web browser; Gatefold does not scrape or automatically copy lyrics from AZLyrics.
- **Preserve user lyrics:** Existing lyrics remain unchanged, and the user can still paste lyrics into Song Properties via Add lyrics. No music files, lyric tags, saved overrides, metadata, or existing play statistics are changed by a browser lookup.
- **AZLyrics licensing:** Automated third-party redistribution/extraction is not enabled without an authorized API or license. An authorized lyrics provider can be integrated later without changing the existing-lyrics-first rule.
- Android PWA and all other Gatefold features are unchanged.

## What's new in 1.2.1

- **Settings → Explore:** Put the three editable rows on separate lines, preserving the exact forgotten-listen wording **"An album counts as a forgotten listen after [number] days"**. Remove parentheses from **"Albums most played [number]"** and **"Top Artists displayed [number]"**. Numeric values, limits, settings IDs, and ranking calculations are unchanged.
- **Settings → Appearance:** Choose among **Dark mode** (the original Gatefold palette), **Light mode** (warm light surfaces, readable dark text), and **Purple Haze** (deep purple backgrounds and neon-pink controls/highlights). Palette previews help identify each mode.
- **Saved theme:** Changes apply immediately, are kept in Gatefold's existing user settings, and restore when the app is launched again. Existing installations default to Dark mode. Artwork retains original aspect ratios and solid black letterboxing.
- Themes cover the main navigation, Explore, Artists, Now Playing, Playlists, Songs, playback bar, settings, search, equalizer, menus, and dialogs. Other desktop behaviors and the Android PWA remain unchanged.

## What's new in 1.1.9

- **Settings → Explore (label changes only):** The forgotten-listen control reads **"An album counts as a forgotten listen after [days] days"**. The other controls read **"Albums most played ([number])"** and **"Top Artists displayed ([number])"**.
- The existing numeric input controls, setting names, maximums, minimums, persisted values, ranking algorithms, and other desktop and Android features are unchanged.

## What's new in 1.1.8

- **Explore:** Change the subtitles to **"Top by minutes listened"** for Most Played and **"Top most played Album Artists"** for Top Artists. Settings → Explore now provides independently editable list sizes (defaults: **50 albums** and **25 Album Artists**; maximums: **500** and **250**).
- **Top Artists:** Rank by cumulative listening time (each track's duration multiplied by its play count, summed across credited albums), displaying **minutes played** instead of play count. Albums with semicolon-separated co-credits contribute their listening time once to each credited Album Artist.
- **Songs:** Display a **Last Played** column by default immediately after **Plays** and before **Genre**, including when upgrading an existing library. Your chosen column visibility is respected afterward; the Columns menu can hide or restore it.
- **Playlists:** Drag playlist entries within the left sidebar to reorder, or use the new up/down buttons. The order is saved and restored across app launches. Song ordering within playlists is unchanged.
- **Artists → selected album:** Replace the top-right X with a full-height button on the far right labeled with the selected **Album Artist's name**; clicking returns to that artist's album grid.
- All other desktop features and the read-only Android PWA remain unchanged.

## What's new in 1.1.7

- **Explore → Most Played (top 50 albums):** Rank albums by **total time listened**, calculated as the sum of `song duration in seconds × song play count` for every track. Sort using the exact total seconds, then display the rounded total as **minutes played**.
- A long album with fewer plays may rank above a shorter album with more plays if its cumulative listening time is higher. Unplayed albums and albums without measurable listening duration do not rank.
- **Unchanged:** The 25 **Top Artists** still rank by number of plays, and Newly Added, Forgotten Listens, Never Played, Random Song, and other desktop and Android features remain unchanged.

## What's new in 1.1.6

- **Explore → Most Played:** Rank up to **50 albums** by total song plays (previously 25), ignoring playlists. The highest-ranked album keeps its existing featured row.
- **Explore → Newly Added / Top Artists:** Use the two-option switch to alternate between the unchanged Newly Added album list and **Top Artists**, which ranks up to **25 Album Artists** by the total plays on their credited albums.
- **Top Artists:** Each artist row displays rank, play count, and album count; selecting a row opens the corresponding **Artists → Album Artist** page. Albums with multiple semicolon-separated credits contribute their plays to each credited Album Artist. Unplayed artists do not appear in the ranking.
- **Quick Play:** When Top Artists is visible, its existing Quick Play button plays the highest-ranked artist's albums; in Newly Added, Quick Play still plays the newest album.
- All other desktop layouts and the read-only Android PWA are unchanged.

## What's new in 1.1.5

- **Artists → selected album:** The main square cover at the top center is 85% of its v1.1.4 size, with the width rule changing from `min(450px, 36dvh, 100%)` to `min(382.5px, 30.6dvh, 85%)`. It remains centered.
- Everything else—including alternative 2:1 album artwork, Playlists, Now Playing, and the Android PWA—remains unchanged.

## What's new in 1.1.4

- **Playlists:** Main playlist cover enlarged by 7% over v1.1.3, from a 1029 px maximum to **1101 px**. The left sidebar playlist thumbnails shrink to 40% of their previous size, from 172 px to **69 px** (rounded).
- **Artists → selected album:** The optional 2:1 alternative album artwork is now anchored to the **bottom center** of the album canvas. Its maximum frame grows by 60%, from 1100 px to **1760 px** wide, preserving the 2:1 ratio. The foreground controls and track list remain usable; oversized backdrop edges are clipped within the canvas.
- **Now Playing:** The central square album cover maximum grows by 9%, from 930 to **1014 px**. It still adapts to the available window height without introducing vertical scrolling.
- **Unchanged:** Independent playlist song scrolling, metadata editing and transfer, chronological albums, and the read-only Android PWA.

## Build the Windows setup installer (no coding required)

This modified source package includes `BUILD_WINDOWS_INSTALLER.cmd`.
On a 64-bit Windows 10 or 11 PC, extract the ZIP and double-click that
file. The script downloads the necessary tools, runs the tests and
attempts to create `Gatefold-Setup-1.2.2.exe` alongside it. An internet
connection is required. See `HOW_TO_CREATE_INSTALLER.txt` for details.

**This ZIP is not itself an installer.** A Windows build must succeed before
any `.exe` is available. The one-click builder has not been verified on
Windows in the environment where the modification was prepared.

---

## Installing on Windows

**Download Gatefold v1.2.2 from the successful Windows installer GitHub Actions workflow (Actions → Windows installer (CI) → Artifacts).** A release may also be published after a version tag is built.

1. Download the `Gatefold-Setup-Windows` artifact from the latest successful [Windows installer workflow](https://github.com/danadamson7/gatefold/actions/workflows/build-windows-installer.yml); extract its ZIP to find `Gatefold-Setup-1.2.2.exe`.
2. Double-click the downloaded file.
3. Windows may show a blue **"Windows protected your PC"** box. This happens because the app isn't signed with a paid certificate, not because anything is wrong. Click **More info**, then **Run anyway**.
4. Choose whether to install for just you or everyone, pick a folder (the default is fine), and click **Install**.
5. Start **Gatefold** from the Start menu or the desktop shortcut.
6. On first launch Gatefold scans your **Music** folder (`C:\Users\<you>\Music`). A thin gold bar under the tabs shows progress.
   - If your music is somewhere else, click the **☰** button (top-left) → **Add folder…** and pick it. You can add several folders, including external drives.

That's it. Everything needed, including the converter for **WMA** files, is in the installer.

**Updating:** download the newer installer from Releases and run it; your play counts and playlists are kept.
**Uninstalling:** *Settings → Apps → Installed apps → Gatefold → Uninstall*. Your play counts and playlists stay in `%APPDATA%\Gatefold`. Delete that folder too if you want everything gone.

## Installing on Linux

1. When a Linux build is published, download its `.AppImage` from the [Releases page](https://github.com/danadamson7/gatefold/releases).
2. Make it executable: right-click → Properties → *Allow executing*, or `chmod +x Gatefold-1.1.3.AppImage`.
3. Double-click it to run. It scans `~/Music` on first launch.

WMA files need `ffmpeg` installed (`sudo apt install ffmpeg`, `sudo dnf install ffmpeg`, etc.). Most distros already have it.

---

## Using Gatefold

The five tabs across the top:

| Tab | What it does |
| --- | --- |
| 🧭 **Explore** | Five quick-play columns: **Most Played** (your top 25 played albums), **Newly Added**, **Forgotten Listens** (albums you used to play but haven't in 60+ days), **Never Played**, and **Random Song**. The round button at the top of each column plays something from it immediately. |
| 𝄞 **Artists** | Album artists down the left (sort **A–Z** or by album **Count**). **All Artists** shows every album in chronological order. Click an album to open its track list. |
| 💿 **Now Playing** | Song list on the left (the playing song is bold), big cover in the middle, lyrics on the right. |
| 📼 **Playlists** | Your playlists with their pictures. Drag songs to reorder them. |
| ♪ **Songs** | Every song in one sortable table. Click a column header to sort; the **Columns** button chooses which columns show. Pick an artist on the left to filter. |

The bar at the bottom has previous / play-pause / next, the song title with a seek bar, volume (0–100%), **repeat** (click to cycle off → all → one), **shuffle**, and the **EQ** button for the 10-band equalizer with presets.

Top-left: **☰** settings and **🔍** search. Top-right: minimize, full screen, exit.

### Tips

- **Right-click almost anything** (a song, album, artist or playlist) for more options: *Add to playlist*, *Play next*, *Song properties…*, *Change album art…*, *Set artist picture…*, and more.
- **Double-click** a song to play it, or hover and click the ▶ that appears.
- **New playlist:** Playlists tab → **+ New**, or right-click any song/album → *Add to playlist* → *New playlist…*. Click a playlist's picture to change it. *Import .m3u playlists* picks up playlists saved by other players.
- **Album art** is taken from the music files or from `folder.jpg` / `cover.jpg` in the album folder. If an album has none, right-click it → *Change album art…* and pick any JPG or PNG.
- **Lyrics** are read from the music files or from a `.lrc` file with the same name as the song (synced `.lrc` lyrics scroll along with the music). You can also type or paste them: Now Playing → **Add lyrics**.
- **Song properties** has separate editable **Artist** and **Album Artist** fields, alongside track title, year, genre, mood, comments and lyrics. Edits are saved inside Gatefold; **your music files are never changed**.
- **Album properties** (open an album → **Properties**) lets you edit the album title, album artist, all-song artist (optional), genre, release year/month/day, disc count, per-disc subtitles, comments and cover art. If an album already has different artists, genres or comments on its songs, leaving the mixed-value field blank preserves the song-specific values. All overrides survive future music-library rescans.
- **Search** (Ctrl+F): choose a song result to open its containing album and highlight the song, without starting playback. Press **Esc** or click the **Esc** button to dismiss search.
- **Album Artist sidebar:** click an entry or focus the sidebar and type an artist name to jump to the matching artist.
- Albums split into folders like **"Album Disc 1" / "Album Disc 2"** or **CD1 / CD2** are combined into a single album with disc headings. You can turn this off in ☰ settings.
- A song counts as "played" once you've listened to half of it (or 4 minutes).

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| Space | Play / pause |
| Ctrl + ← / → | Previous / next song |
| Ctrl + 1 … 5 | Switch tab |
| Ctrl + F | Search |
| F11 | Full screen |
| Esc | Close a panel / go back |

### Supported formats

MP3, FLAC, WMA, M4A/AAC, Ogg Vorbis, Opus, WAV, and also APE and ALAC. WMA, APE and ALAC are converted in the background the first time they play, so there's a brief pause on the first play only.

---

## Download the latest Windows installer from GitHub

Whenever a commit is pushed to `main`, GitHub Actions will try to build the Windows setup executable. You can also start it manually:

1. Open [Windows installer (CI)](https://github.com/danadamson7/gatefold/actions/workflows/build-windows-installer.yml).
2. Open the latest successful run and download the `Gatefold-Setup-Windows` artifact.
3. Extract its ZIP and run `Gatefold-Setup-1.2.2.exe` on Windows.

The executable is not code-signed, so Windows SmartScreen may show a warning. The existing `release.yml` builds Windows and Linux release packages from version tags. For v1.0.6, update the version in `package.json` and `package-lock.json` and publish the new code using the same GitHub repository.

---

## For developers

Requires Node.js 20+.

```sh
npm ci
npm start                             # run from source
npm test                              # metadata and ranking regression tests
python3 tools/make_test_library.py    # generate a small tagged test library in ./test-library
npm run shots                         # headless UI tour against ./test-library, screenshots in ./shots
npm run dist:linux                    # build the AppImage
npm run dist:win                      # build the Windows installer
```

The Windows build bundles `vendor/ffmpeg/win32/ffmpeg.exe`, which is not in git. Get it from the [BtbN FFmpeg builds](https://github.com/BtbN/FFmpeg-Builds/releases) (`ffmpeg-master-latest-win64-lgpl.zip` → `bin/ffmpeg.exe`, plus its `LICENSE.txt`). Building the Windows installer on Linux needs `wine` on the PATH.

Built with [Electron](https://www.electronjs.org/) and [music-metadata](https://github.com/Borewit/music-metadata). The Windows installer includes [FFmpeg](https://ffmpeg.org/) (LGPL) for WMA/APE/ALAC playback.

## License

MIT. See [LICENSE](LICENSE).

## Gatefold Mobile (Android PWA)

The `pwa/` directory contains a **read-only**, offline-capable Android music browser/player. It does not change album/song properties or desktop settings. It **does not automatically stream from Windows**: use Settings → Statistics → Export metadata in Gatefold, copy the JSON and audio files to the phone, then import them into the PWA. Unsupported browser codecs require audio conversion. For install steps and GitHub Pages hosting, see [`pwa/README.md`](pwa/README.md).

## Metadata transfer between Gatefold installations

Settings → Statistics → **Export metadata** creates a portable JSON file with song and album overrides, play counts, timestamps, and playlist membership, without audio or custom art. On another installation, scan your music folder first, then use Settings → Statistics → **Import metadata**. Matching songs keep their play counts and edited fields. Filename/album/disc/track/duration identifiers are used when original paths differ; unmatched and ambiguous songs are skipped. Re-importing the same export replaces matched statistics instead of adding counts.
