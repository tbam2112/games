import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../web/js/rules.js';
import { choose } from '../web/js/computer.js';
import { createStore } from '../web/js/store.js';
import { at, layout, seeded } from './helpers.js';

const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };

test('after a hit the computer tries a square next to it', () => {
  for (let s = 0; s < 200; s++) {
    const g = R.newGame(seeded(s));
    g.me.ps = layout();
    g.me.mk = { [at('B4')]: 'hit', [at('B3')]: 'miss' };
    const shot = choose(g, seeded(s));
    assert.equal(shot.bird, 'robin');
    assert.ok(['A4', 'C4', 'B5'].includes(R.name(shot.at)));
  }
});
test('the computer never peeks: moving hidden things does not change its choice', () => {
  for (let s = 0; s < 500; s++) {
    const g = R.newGame(seeded(s)), h = structuredClone(g);
    h.me.ps = R.scatter(seeded(s + 9999));
    g.me.mk = h.me.mk = { 7: 'miss', 22: 'miss' };
    assert.deepEqual(choose(g, seeded(s)), choose(h, seeded(s)));
  }
});
test('2,000 whole games: every shot legal, every state can be saved and loaded, always a winner', () => {
  const store = createStore(box());
  for (let s = 0; s < 2000; s++) {
    const random = seeded(s), walk = s % 2 === 1;
    let g = R.newGame(random), shots = 0;
    R.openPark(g);
    while (g.phase === 'play') {
      assert.ok(++shots < 121);
      // my side plays like the computer, seen from the other end
      const shot = g.turn === 'foe' ? choose(g, random) : choose({ me: g.foe, foe: g.me }, random);
      R.shoot(g, shot, { walk, random });
      if (s < 200) { store.saveGame(g); const back = store.loadGame(); assert.deepEqual(back, g); g = back; }
    }
    assert.ok(g[g.win ? 'foe' : 'me'].ps.every(p => R.down(g[g.win ? 'foe' : 'me'], p)));
  }
});
test('damaged or outdated saves are ignored', () => {
  const b = box(), store = createStore(b), key = 'park-splat.game', good = R.newGame(seeded(3));
  assert.equal(store.loadGame(), null);
  assert.ok(store.saveGame(good) && store.loadGame());
  const broken = [
    g => { g.me.ps.pop(); }, g => { g.me.ps[0].x = 9; }, g => { g.foe.ps[1] = { ...g.foe.ps[0], t: 1 }; }, g => { g.foe.mk = { 77: 'miss' }; },
    g => { g.foe.mk = { [R.square(...R.cells(g.foe.ps[0])[0])]: 'miss' }; }, g => { g.phase = 'end'; }, g => { g.turn = 'cat'; }, g => { g.me.sp = {}; }, g => { delete g.foe; },
  ];
  for (const f of broken) { const g = structuredClone(good); f(g); store.saveGame(g); assert.equal(store.loadGame(), null, String(f)); }
  for (const text of ['', 'nonsense', 'null', '{"v":0}', JSON.stringify({ v: 0, game: good })]) { b.m.set(key, text); assert.equal(store.loadGame(), null); }
});
test('settings are remembered, and odd values dropped', () => {
  const store = createStore(box());
  assert.deepEqual(store.loadSettings(), {});
  store.saveSettings({ sound: false, walk: 'yes', view: 'fill', extra: 1 });
  assert.deepEqual(store.loadSettings(), { sound: false, view: 'fill' });
});
test('blocked storage does no harm', () => {
  const no = () => { throw new Error('blocked'); }, store = createStore({ getItem: no, setItem: no });
  assert.equal(store.saveGame(R.newGame()), false);
  assert.equal(store.loadGame(), null);
  assert.deepEqual(createStore(undefined).loadSettings(), {});
});
