/* The computer player. It only uses what a person could see: marks on the grid, and things already finished. */
import { FLOCKS, W, H, inside, openHits, pick, square } from './rules.js';

export function choose(game, random = Math.random) {
  const park = game.me, free = [...Array(W * H).keys()].filter(i => !park.mk[i]);
  const near = openHits(park)
    .flatMap(i => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i % W + a, Math.floor(i / W) + b]))
    .filter(c => inside(...c)).map(c => square(...c)).filter(i => !park.mk[i]);
  const flocks = FLOCKS.filter(f => game.foe.sp[f]);
  const bird = !near.length && flocks.length && random() < .3 ? pick(flocks, random) : 'robin';
  const middle = free.filter(i => i % W > 0 && i % W < W - 1 && i >= W && i < W * (H - 1));
  const checker = free.filter(i => (i % W + Math.floor(i / W)) % 2);
  const from = [near, bird === 'robin' ? [] : middle, checker, free].find(list => list.length);
  return { bird, at: pick(from, random), dir: Math.floor(random() * 4) };
}
