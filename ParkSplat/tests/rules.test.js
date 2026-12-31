import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../web/js/rules.js';
import { at, layout, seeded } from './helpers.js';

const playing = () => {
  const g = R.newGame(seeded(1));
  g.me.ps = layout();
  g.foe.ps = layout();
  R.openPark(g);
  return g;
};
const labels = list => list.map(R.name).sort();

test('things have the agreed sizes, none smaller than two squares', () => {
  assert.deepEqual(R.THINGS.map(t => [t.key, t.w, t.h]), [['picnic', 2, 2], ['bench', 3, 1], ['cart', 2, 1], ['dog', 2, 1], ['pram', 2, 1]]);
});
test('a new park always has five things on the grid, none overlapping', () => {
  for (let s = 0; s < 3000; s++) {
    const all = R.scatter(seeded(s)).flatMap(R.cells);
    assert.equal(all.length, 13);
    assert.ok(all.every(c => R.inside(...c)));
    assert.equal(new Set(all.map(c => R.square(...c))).size, 13);
  }
});
test('turning a thing keeps the park legal', () => {
  for (let s = 0; s < 3000; s++) {
    const random = seeded(s), ps = R.scatter(random), p = R.pick(ps, random), r = p.r;
    const turned = R.turnThing(ps, p);
    assert.equal(p.r, turned ? (r + 1) % 4 : r);
    assert.ok(ps.every(q => R.fits(ps, q)));
  }
});
test('robin hits one square', () => assert.deepEqual(R.landing('robin', at('C3'), 0), [at('C3')]));
test('geese make a V of three that can face four ways', () => {
  assert.deepEqual([0, 1, 2, 3].map(d => labels(R.landing('geese', at('E3'), d))),
    [['D2', 'D4', 'E3'], ['D2', 'E3', 'F2'], ['E3', 'F2', 'F4'], ['D4', 'E3', 'F4']]);
});
test('droppings off the grid are lost', () => {
  assert.deepEqual(labels(R.landing('geese', at('A1'), 0)), ['A1']);
  assert.deepEqual(labels(R.zone('pigeons', at('J6'))), ['I5', 'I6', 'J5', 'J6']);
});
test('pigeons drop three on different squares in the 3x3, reaching all nine', () => {
  const seen = new Set(), zone = R.zone('pigeons', at('E3'));
  for (let s = 0; s < 300; s++) {
    const list = R.landing('pigeons', at('E3'), 0, seeded(s));
    assert.equal(new Set(list).size, 3);
    list.forEach(i => { assert.ok(zone.includes(i)); seen.add(i); });
  }
  assert.equal(seen.size, 9);
});
test('one shot a turn, even after a hit', () => {
  const g = playing(), hit = R.shoot(g, { bird: 'robin', at: at('A1') });
  assert.equal(hit.hits, 1);
  assert.deepEqual(hit.ruined, []);
  assert.equal(g.turn, 'foe');
  assert.equal(R.shoot(g, { bird: 'robin', at: at('J6') }).hits, 0);
  assert.equal(g.me.mk[at('J6')], 'miss');
  assert.equal(g.turn, 'me');
});
test('a thing is ruined only when its last square is covered', () => {
  const g = playing();
  R.shoot(g, { bird: 'robin', at: at('A4') });
  R.shoot(g, { bird: 'robin', at: at('J1') });
  assert.deepEqual(R.openHits(g.foe), [at('A4')]);
  assert.deepEqual(R.shoot(g, { bird: 'robin', at: at('B4') }).ruined, [2]);
  assert.deepEqual(R.openHits(g.foe), []);
});
test('shots that are not allowed are refused and change nothing', () => {
  const g = playing();
  R.shoot(g, { bird: 'robin', at: at('A1') });
  R.shoot(g, { bird: 'robin', at: at('J1') });
  g.me.sp.geese = 0;
  const before = structuredClone(g);
  for (const shot of [{ bird: 'robin', at: at('A1') }, { bird: 'geese', at: at('E3') }, { bird: 'hawk', at: 5 }, { bird: 'robin', at: 60 }, { bird: 'robin', at: null }])
    assert.throws(() => R.shoot(g, shot));
  assert.deepEqual(g, before);
  assert.ok(!R.canShoot(R.newGame(), { bird: 'robin', at: 0 }), 'not before the park opens');
});
test('both sides get one more of each flock every 8 turns, and unused ones are kept', () => {
  const g = playing(), empty = [...Array(60).keys()].filter(i => !layout().flatMap(R.cells).some(c => R.square(...c) === i));
  R.shoot(g, { bird: 'geese', at: at('J3') });
  assert.deepEqual(g.me.sp, { geese: 0, pigeons: 1 });
  R.shoot(g, { bird: 'robin', at: empty[0] });
  for (let turn = 2; turn <= 16; turn++) {
    const a = empty.find(i => !g.foe.mk[i]), b = empty.find(i => !g.me.mk[i]);
    R.shoot(g, { bird: 'robin', at: a });
    const { refill } = R.shoot(g, { bird: 'robin', at: b });
    assert.equal(refill, turn % 8 === 0, `turn ${turn}`);
  }
  assert.deepEqual(g.me.sp, { geese: 2, pigeons: 3 });
  assert.deepEqual(g.foe.sp, { geese: 3, pigeons: 3 });
});
test('ruining the fifth thing wins at once', () => {
  const g = playing(), squares = layout().flatMap(R.cells).map(c => R.square(...c));
  squares.forEach((i, n) => {
    R.shoot(g, { bird: 'robin', at: i });
    if (n < squares.length - 1) R.shoot(g, { bird: 'robin', at: [...Array(60).keys()].find(k => !g.me.mk[k] && !squares.includes(k)) });
  });
  assert.equal(g.phase, 'end');
  assert.equal(g.win, true);
});
test('stroller: from E4-F4 facing right it has exactly these eight moves', () => {
  const p = { t: 4, x: 4, y: 3, r: 0 }, side = { ps: [p], mk: {} };
  const where = o => labels(R.cells({ t: 4, ...o }).map(c => R.square(...c))).join('-');
  assert.deepEqual(R.rolls(side, p).map(where).sort(), ['C4-D4', 'D4-E4', 'E3-E4', 'E4-E5', 'F3-F4', 'F4-F5', 'F4-G4', 'G4-H4']);
  side.mk[at('G4')] = 'miss';
  assert.ok(!R.rolls(side, p).map(where).some(w => w.includes('G4')), 'never onto or through poop');
  side.mk[at('E4')] = 'hit';
  assert.deepEqual(R.rolls(side, p), [], 'stays put once hit');
});
test('stroller: every move on 20,000 random boards is legal', () => {
  let moves = 0;
  for (let s = 0; s < 20000; s++) {
    const random = seeded(s), side = { ps: R.scatter(random), mk: {} }, p = side.ps[4];
    const mine = new Set(R.cells(p).map(c => R.square(...c)));
    for (let k = 0; k < 12; k++) { const i = Math.floor(random() * 60); if (!mine.has(i)) side.mk[i] = 'miss'; }
    for (const o of R.rolls(side, p)) {
      moves++;
      const q = { t: 4, ...o }, to = R.cells(q);
      assert.ok(R.fits(side.ps.slice(0, 4), q) && to.every(c => !side.mk[R.square(...c)]));
      if (o.r === p.r) {
        const step = Math.abs(q.x - p.x) + Math.abs(q.y - p.y);
        assert.ok(step === 1 || step === 2);
      } else assert.equal(to.filter(c => mine.has(R.square(...c))).length, 1, 'one end stays put');
    }
  }
  assert.ok(moves > 50000);
});
test('strollers walk only when switched on, once a round', () => {
  const spot = g => JSON.stringify([g.me.ps[4], g.foe.ps[4]]), g = playing(), start = spot(g);
  R.shoot(g, { bird: 'robin', at: at('J1') });
  R.shoot(g, { bird: 'robin', at: at('J1') });
  assert.equal(spot(g), start);
  R.shoot(g, { bird: 'robin', at: at('J2') }, { walk: true });
  assert.equal(spot(g), start);
  const { rolled } = R.shoot(g, { bird: 'robin', at: at('J2') }, { walk: true, random: seeded(4) });
  assert.deepEqual(rolled, { x: 4, y: 5 });
  assert.notEqual(spot(g), start);
});
