#!/usr/bin/env python3
"""Build Deckhouse into one self-contained index.html.

    python3 build.py          -> index.html
    python3 build.py --test   -> index.test.html (adds a window.__dbg hook for the tests)
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(HERE, 'src') + os.sep
REPO = 'Sunset-Soda/Deckhouse'   # where the in-app updater looks for releases
r = lambda f: open(S + f, encoding='utf-8').read()
version = open(os.path.join(HERE, 'VERSION')).read().strip()

ui = ''.join(r(f) for f in ('app_head.js', 'app_casc.js', 'app_core.js', 'app_set.js', 'app_tail.js'))
GAMES = ['klondike', 'freecell', 'spider', 'pyramid', 'tripeaks', 'crazy8', 'golf', 'accordion',
         'yukon', 'blackjack', 'gofish', 'hearts', 'gin']
scripts = ['log.js', 'common.js'] + [g + '.js' for g in GAMES] + ['how.js']
body = r('body.html').replace('{{DECOS}}', r('decos.html')).replace('{{OPTS}}', r('opts.html'))
js = '\n'.join(r(f) for f in scripts) + '\n' + ui
if '--test' in sys.argv:
    js = js.replace('initDecks().then(function () { deckReady = true; });',
        'initDecks().then(function () { deckReady = true; }); window.__dbg={set:function(s){st=s;render();},get:function(){return st;},win:function(){startedAt=Date.now()-90000;onWin();},render:render};')
page = f'''<title>Deckhouse</title>
<meta name="claude:viewport-fit-sides" content="cover">
{r('fonts.html')}
<style>
{r('tokens.css')}
{r('art.css')}
{r('picker.css')}
{r('game.css')}
</style>
{r('bgart.html')}
{body}
<script>
{js}
</script>
'''
page = page.replace('{{VERSION}}', version).replace('{{REPO}}', REPO)
out = 'index.test.html' if '--test' in sys.argv else 'index.html'
open(os.path.join(HERE, out), 'w', encoding='utf-8').write(page)
print(out, len(page), 'bytes, version', version)
