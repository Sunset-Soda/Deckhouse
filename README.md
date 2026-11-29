# Deckhouse

Thirteen card games in one page, dressed in all 16 [Cubley](https://github.com/Sunset-Soda/Cubley) themes.

- **Solitaire:** Klondike, FreeCell, Spider, Yukon, Golf, Pyramid, TriPeaks, Accordion
- **Against the computer:** Crazy Eights (16 house rules), Go Fish (6 house rules), Hearts, Gin Rummy, Blackjack
- Hints (`H`, then `Enter` to play), undo, how-to-play for every game, custom card sets per theme.
- **Settings** (gear in the header): house rules, update checker, session logs, about.

## Build

```
python3 build.py          # writes index.html (single self-contained file)
python3 build.py --test   # writes index.test.html, used by the browser tests
```

Edit files in `src/`, bump `VERSION`, rebuild. `index.html` is committed so it can be wrapped as-is.

## Tests

```
node tests/test_games.js     # plays every game with a bot, checks card conservation
node tests/c8rules.js        # Crazy Eights rule fuzz
node tests/gfrules.js        # Go Fish rule fuzz
node tests/ui_set.js         # settings, update check (mocked GitHub), logs  (needs Playwright)
node tests/ui_update_install.js  # in-app install flow with a mock desktop host
node tests/updater_node.js   # AppImage swap safety checks (size, checksum, ELF)
```

## Updates

Settings → Updates checks the newest **GitHub Release** of `Sunset-Soda/Deckhouse` (when the app opens and whenever the
Updates tab is opened; this can be turned off). When one is newer, a notice appears and the gear shows a dot.

- **AppImage:** *Install* downloads the new AppImage and swaps it in place of the running one. The file is only
  used if it is the right size, matches GitHub's checksum and is really a program; otherwise nothing changes.
  Then *Restart now* starts the new version.
- **Anywhere else** (web page, `npm start`): a link to the download / release page.

To ship an update: edit `VERSION`, commit, push to `main`. The workflow builds the AppImage and publishes the
release `v<version>`.

## Logs

Every launch writes a session log (environment, settings, each move, errors, and a game-state snapshot) to
IndexedDB and keeps the last 10. Settings → Logs lets you download or copy any of them.

## AppImage (Linux)

The desktop app is a thin [Electron](https://www.electronjs.org/) shell (`electron/`) around `index.html`.

**Easiest: let GitHub build it.** The *Build AppImage* workflow runs whenever `VERSION` changes on `main`.
It builds `Deckhouse-<version>-x64.AppImage`, creates the release `v<version>` and attaches the file.
To release: edit `VERSION`, commit, push. (Pushing a `v*` tag works too.)

It also runs by hand from the Actions tab (*Run workflow*); the AppImage is then a downloadable build artifact.

**Or build locally** (needs Node 20+ and Python 3):

```
npm install
npm run dist          # -> dist/Deckhouse-<version>-x64.AppImage
chmod +x dist/*.AppImage && ./dist/Deckhouse-*.AppImage
npm start             # run unpackaged while developing
```

The app writes a live log to `~/.config/Deckhouse/logs/` as well as the in-app session logs, and the
Logs tab saves through a normal Save dialog.

### Host hook

The shell exposes `window.solitaireHost` (see `electron/preload.js`). The page uses it if present:

| member | purpose |
| --- | --- |
| `info` | object with extra environment details, written to every log |
| `log(line)` | receives every log line, mirrored to a file on disk |
| `saveLog(name, text)` | called by the Logs tab instead of a browser download |
| `installUpdate({tag,url,size,sha256,name})`, `onUpdateProgress(cb)`, `restart()` | in-place update; `info.canInstall` must be true for the *Install* button to show |

None of these are required; without them the app runs as a plain web page.
