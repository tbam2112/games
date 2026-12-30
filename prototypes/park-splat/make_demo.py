"""Builds the shareable demo (../park-splat-demo) from this prototype: same game, without the testing tools.
Run after changing index.html or anim.js:  python3 make_demo.py"""
import pathlib, shutil
here = pathlib.Path(__file__).parent
out = here.parent / 'park-splat-demo'
s = (here / 'index.html').read_text()

def swap(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:70])
    s = s.replace(a, b)

def cut(a, b, new=''):
    """replace everything from a up to (not including) b"""
    global s
    assert s.count(a) == 1, (s.count(a), a[:70])
    i = s.index(a); j = s.index(b, i); s = s[:i] + new + s[j:]

swap('<title>Splat in the park</title>', '<title>Splat in the Park demo</title>')
swap('<h1>Splat in the park</h1>', '<h1>Splat in the Park</h1>')
cut('<meta name="claude:search"', '\n', '<meta name="claude:search" content="A playable demo of a Battleship-style game set in a park. Hide your picnic, bench, hot dog cart, dog walker and stroller, then trade turns with a computer opponent, sending a robin, geese or pigeons to splat squares in their park. Ruin a thing\'s day to see its cartoon scene. Drawn as a half-folded phone on a sunny yellow page, with three view settings.">')
# testing tools: animation reel and feature switches
cut('<div class="reel">', '<div class="opts">')
cut('<button class="pill" id="walk">', '<button class="pill" id="new">')
cut("$('walk').ariaPressed", '\n')
cut("$('walk').onclick", "$('new').onclick")
cut('/* ---------- animation reel', '/* ---------- pattern cards')
cut('.reel{', '\n'); cut('.row{', '\n')
# rules for first-time players
swap('<h2>Meet the flock</h2>', '<h2>How to play</h2><p class="rule how">Drag your things around your park and tap one to turn it, then open the park. Pick a bird, tap a square in their park and press Drop. A red burst is a hit. Cover every square of something to ruin its day, and ruin all five before they ruin yours.</p>')
swap('.rule{', '.how{margin:-8px 0 28px!important}.rule{')
out.mkdir(exist_ok=True)
(out / 'index.html').write_text(s)
shutil.copy(here / 'anim.js', out / 'anim.js')
print('built', out)
