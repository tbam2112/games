/* The rules of the game. No screen, sound or storage in here, so it can be tested on its own.
   A game is plain data that can be saved as JSON:
     { phase: 'set' | 'play' | 'end', turn: 'me' | 'foe', n: my shots so far, win, me: side, foe: side }
     side  = { ps: things, mk: { square: 'hit' | 'miss' }, sp: { geese, pigeons } }
     thing = { t: index in THINGS, x, y: top left square, r: quarter turns }
   Squares are numbered 0-59, left to right and top to bottom. */

export const W = 10, H = 6;
export const REFILL = 8; // every this many turns each, both sides get one more of each flock
export const THINGS = [
  { key: 'picnic', w: 2, h: 2 },
  { key: 'bench', w: 3, h: 1 },
  { key: 'cart', w: 2, h: 1 },
  { key: 'dog', w: 2, h: 1 },
  { key: 'pram', w: 2, h: 1 },
];
export const STROLLER = 4;
export const FLOCKS = ['geese', 'pigeons'];

export const pick = (list, random = Math.random) => list[Math.floor(random() * list.length)];
export const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const square = (x, y) => y * W + x;
export const name = i => 'ABCDEFGHIJ'[i % W] + (Math.floor(i / W) + 1);
export const other = who => (who === 'me' ? 'foe' : 'me');

/* ---------- things in a park ---------- */
export const size = p => {
  const { w, h } = THINGS[p.t];
  return p.r % 2 ? [h, w] : [w, h];
};
export const cells = p => {
  const [w, h] = size(p), out = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.push([p.x + i, p.y + j]);
  return out;
};
const squares = p => cells(p).map(c => square(...c));
const takenBy = things => new Set(things.flatMap(squares));

/* does p lie on the grid, clear of everything else in things? */
export const fits = (things, p) => {
  const taken = takenBy(things.filter(q => q !== p));
  return cells(p).every(c => inside(...c) && !taken.has(square(...c)));
};
export function scatter(random = Math.random) {
  const things = [], n = k => Math.floor(random() * k);
  THINGS.forEach((_, t) => {
    let p;
    do p = { t, x: n(W), y: n(H), r: n(4) }; while (!fits(things, p));
    things.push(p);
  });
  return things;
}
/* turns p a quarter turn in place, or to the nearest spot with room; leaves it alone if there is none */
export function turnThing(things, p) {
  const others = things.filter(q => q !== p), next = { ...p, r: (p.r + 1) % 4 }, [w, h] = size(next);
  next.x = Math.min(p.x, W - w);
  next.y = Math.min(p.y, H - h);
  if (!fits(others, next)) {
    let best = null;
    for (let y = 0; y <= H - h; y++) for (let x = 0; x <= W - w; x++) {
      const far = Math.abs(x - p.x) + Math.abs(y - p.y);
      if ((!best || far < best.far) && fits(others, { ...next, x, y })) best = { x, y, far };
    }
    if (!best) return false;
    next.x = best.x;
    next.y = best.y;
  }
  Object.assign(p, next);
  return true;
}

/* ---------- a game ---------- */
export const newGame = (random = Math.random) => {
  const side = () => ({ ps: scatter(random), mk: {}, sp: { geese: 1, pigeons: 1 } });
  return { phase: 'set', turn: 'me', n: 0, win: false, me: side(), foe: side() };
};
export const openPark = game => { game.phase = 'play'; };

/* every square of it is covered */
export const down = (side, p) => squares(p).every(i => side.mk[i] === 'hit');
/* hits on things that are not finished yet */
export const openHits = side => {
  const done = takenBy(side.ps.filter(p => down(side, p)));
  return Object.keys(side.mk).map(Number).filter(i => side.mk[i] === 'hit' && !done.has(i));
};

/* squares a bird might hit when aimed at a square; dir turns the geese */
export function zone(bird, at, dir = 0) {
  const x = at % W, y = Math.floor(at / W);
  let spots = [[0, 0]];
  if (bird === 'geese') {
    spots = [[0, 0], [-1, -1], [-1, 1]].map(([i, j]) => {
      for (let k = 0; k < dir; k++) [i, j] = [-j, i];
      return [i, j];
    });
  } else if (bird === 'pigeons') {
    spots = [];
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) spots.push([i, j]);
  }
  return spots.map(([i, j]) => [x + i, y + j]).filter(c => inside(...c)).map(c => square(...c));
}
/* where the droppings really land */
export function landing(bird, at, dir, random = Math.random) {
  const spots = zone(bird, at, dir);
  if (bird !== 'pigeons') return spots;
  const out = [];
  while (out.length < 3 && spots.length) out.push(spots.splice(Math.floor(random() * spots.length), 1)[0]);
  return out;
}
export const canShoot = (game, { bird, at }) => {
  if (game.phase !== 'play' || !Number.isInteger(at) || at < 0 || at >= W * H) return false;
  if (bird === 'robin') return !game[other(game.turn)].mk[at];
  return FLOCKS.includes(bird) && game[game.turn].sp[bird] > 0;
};

/* Plays one whole shot for the side whose turn it is and passes the turn. Changes game. Returns what happened, for
   the screen to act out: { list: squares in order, hits: new hits, ruined: things finished by this shot,
   refill, rolled: my stroller before it walked } */
export function shoot(game, { bird, at, dir = 0 }, { walk = false, random = Math.random } = {}) {
  if (!canShoot(game, { bird, at })) throw new Error(`not allowed: ${bird} at ${at}`);
  const by = game.turn, side = game[other(by)], before = side.ps.filter(p => down(side, p));
  if (bird !== 'robin') game[by].sp[bird]--;
  if (by === 'me') game.n++;

  const list = landing(bird, at, dir, random), things = takenBy(side.ps);
  let hits = 0;
  for (const i of list) {
    if (side.mk[i]) continue;
    side.mk[i] = things.has(i) ? 'hit' : 'miss';
    if (things.has(i)) hits++;
  }
  const done = side.ps.filter(p => down(side, p));
  const result = { by, list, hits, ruined: done.filter(p => !before.includes(p)).map(p => p.t), refill: false, rolled: null };
  if (done.length === THINGS.length) {
    game.phase = 'end';
    game.win = by === 'me';
    return result;
  }
  game.turn = other(by);
  if (by === 'foe') { // both sides have had a turn: a round is over
    if (walk) result.rolled = walkStrollers(game, random);
    if (game.n % REFILL === 0) {
      result.refill = true;
      for (const who of ['me', 'foe']) for (const f of FLOCKS) game[who].sp[f]++;
    }
  }
  return result;
}

/* ---------- walking stroller ---------- */
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/* Every place the stroller may go next. Straight ahead or back: one or two squares. Turning: one end stays put and
   the other swings to a square touching it. It never enters or crosses a square with poop on it or another thing,
   and stops for good once hit. */
export function rolls(side, p) {
  if (squares(p).some(i => side.mk[i])) return [];
  const taken = takenBy(side.ps.filter(q => q !== p));
  const free = ([x, y]) => inside(x, y) && !side.mk[square(x, y)] && !taken.has(square(x, y));
  const step = ([x, y], [i, j], n = 1) => [x + i * n, y + j * n];
  const d = DIR[p.r], back = p.r < 2 ? [p.x, p.y] : step([p.x, p.y], d, -1), front = step(back, d);
  const place = (from, r) => {
    const to = step(from, DIR[r]);
    return { x: Math.min(from[0], to[0]), y: Math.min(from[1], to[1]), r };
  };
  const out = [];
  for (const [end, way] of [[front, 1], [back, -1]])
    for (let n = 1; n < 3 && free(step(end, d, way * n)); n++) out.push(place(step(back, d, way * n), p.r));
  for (const r of [(p.r + 1) % 4, (p.r + 3) % 4])
    for (const pivot of [front, back]) if (free(step(pivot, DIR[r]))) out.push(place(pivot, r));
  return out;
}
function walkStrollers(game, random) {
  let mine = null;
  for (const who of ['me', 'foe']) {
    const p = game[who].ps.find(q => q.t === STROLLER), options = rolls(game[who], p);
    if (!options.length) continue;
    if (who === 'me') mine = { x: p.x, y: p.y };
    Object.assign(p, pick(options, random));
  }
  return mine;
}

/* ---------- saved games ---------- */
/* is this really a game we can carry on with? Guards against damaged or outdated saves. */
export function isGame(g) {
  const count = n => Number.isInteger(n) && n >= 0;
  const goodSide = s => {
    if (!s || !Array.isArray(s.ps) || s.ps.length !== THINGS.length || !s.mk || !s.sp) return false;
    if (!s.ps.every((p, i) => p && p.t === i && count(p.x) && count(p.y) && count(p.r) && p.r < 4)) return false;
    if (!s.ps.every(p => fits(s.ps, p)) || !FLOCKS.every(f => count(s.sp[f]))) return false;
    const things = takenBy(s.ps);
    return Object.entries(s.mk).every(([i, m]) => count(+i) && +i < W * H && m === (things.has(+i) ? 'hit' : 'miss'));
  };
  if (!g || !['set', 'play', 'end'].includes(g.phase) || !['me', 'foe'].includes(g.turn) || !count(g.n)) return false;
  if (!goodSide(g.me) || !goodSide(g.foe)) return false;
  const beaten = ['me', 'foe'].some(who => g[who].ps.every(p => down(g[who], p)));
  return beaten === (g.phase === 'end');
}
