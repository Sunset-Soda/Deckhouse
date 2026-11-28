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
node tests/ui_set.js         # settings, updater (mocked GitHub), logs  (needs Playwright)
```

## Updates

Settings → Updates reads the newest **GitHub Release** of `Sunset-Soda/Deckhouse` (change it in
`build.py` or in the app under *Update source*). It prefers an asset ending in `.AppImage`, shows the release
notes and a download link. It never downloads or installs by itself. To ship an update: bump `VERSION`,
rebuild, publish a release whose tag is the new version (e.g. `v1.1.0`) and attach the AppImage.

## Logs

Every launch writes a session log (environment, settings, each move, errors, and a game-state snapshot) to
IndexedDB and keeps the last 10. Settings → Logs lets you download or copy any of them.

## Wrapping as an AppImage

The app is the single file `index.html`. A desktop wrapper may optionally expose `window.solitaireHost`
(before the page loads) to hook in:

| member | purpose |
| --- | --- |
| `info` | object with extra environment details, written to every log |
| `log(line)` | receives every log line, e.g. to mirror to a file on disk |
| `saveLog(name, text)` | called by the Logs tab instead of a browser download |
| `installUpdate({tag,url,name})` | if present, an *Install update* button appears |

None of these are required; without them the app runs as a plain web page.
