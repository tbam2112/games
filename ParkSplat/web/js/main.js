/* Runs a game: turns, taps, saving. Rules are in rules.js, drawing in screen.js, birds and scenes in anim.js. */
import { H, THINGS, W, canShoot, fits, name, newGame, openPark, other, scatter, shoot, size, turnThing } from './rules.js';
import { choose } from './computer.js';
import { createStore } from './store.js';
import { setSound, sound } from './sound.js';
import { BIRDS, calm, draw as paint, pop, rollStroller, spots } from './screen.js';
import { pat } from './art.js';
import { Anim } from './anim.js';
import { installed, setUpInstall } from './install.js';

const $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms));
const store = createStore(), homeView = () => (innerWidth <= 600 ? 'flat' : 'tilt');
const settings = { sound: true, walk: false, view: installed() ? 'fill' : homeView(), ...store.loadSettings() };
const SETUP = ['Set up your park', 'Drag things to move them. Tap one to turn it.'], READY = 'Pick a bird, tap their park, then Drop.';

let game, run = 0, scene = false; // run goes up with every new game, so an old game's animation knows to stop
const ui = { bird: 'robin', dir: 0, aim: null, busy: false, say: '', sub: '' };
const draw = () => paint(game, ui, settings);
const tell = (say, sub) => { ui.say = say; ui.sub = sub; draw(); };
const keep = () => store.saveSettings(settings);

/* ---------- turns ---------- */
/* The shot is worked out and saved first, then acted out. Closing the app halfway can't lose or replay a turn. */
async function attack(shot) {
  const me = ++run, stale = () => me !== run, by = game.turn, who = other(by), mine = by === 'me';
  const next = structuredClone(game), result = shoot(next, shot, { walk: settings.walk });
  store.saveGame(next);
  ui.busy = true;
  ui.aim = null;
  game.n = next.n;
  if (mine) game.me.sp = { ...next.me.sp };
  tell(mine ? `${BIRDS[shot.bird].n} inbound, ${name(shot.at)}` : `They call ${name(shot.at)}`,
    mine ? 'Watch the hinge.' : { robin: 'One robin overhead.', geese: 'Geese, in formation!', pigeons: 'Pigeons. So many pigeons.' }[shot.bird]);

  const land = i => {
    if (stale() || game[who].mk[i]) return;
    const hit = next[who].mk[i] === 'hit';
    game[who].mk[i] = next[who].mk[i];
    pop(who, i);
    hit ? sound.hit() : sound.miss();
    draw();
  };
  await fly(shot.bird, result.list, who, land, stale);
  if (stale()) return;
  if (result.ruined.length) {
    await wait(350);
    for (const t of result.ruined) {
      if (stale()) return;
      await ruin(t, !mine);
    }
    if (stale()) return;
  }
  const { hits, ruined } = result, names = ruined.map(t => Anim.SCENE[THINGS[t].key].name).join(' and ');
  tell(hits > 1 ? `${hits} hits!` : hits ? 'Hit!' : 'Miss',
    ruined.length ? `${mine ? 'You' : 'They'} ruined ${mine ? 'their' : 'your'} ${names}'s day.`
      : hits ? (mine ? 'Somebody over there is not happy.' : 'Right on the head.') : 'Only grass.');
  await wait(1300);
  if (stale()) return;
  game = next;
  carryOn(result);
}
function carryOn({ refill = false, rolled = null, resumed = false } = {}) {
  if (game.phase === 'set') return tell(...SETUP);
  if (game.phase === 'end') {
    ui.busy = false;
    return tell(game.win ? 'You win the park' : 'They win this one',
      game.win ? 'Everything they own needs a wash.' : 'Everything you own needs a wash.');
  }
  if (game.turn === 'foe') return computerTurn();
  ui.busy = false;
  if (ui.bird !== 'robin' && !game.me.sp[ui.bird]) ui.bird = 'robin';
  tell('Your turn', resumed ? 'Welcome back. Your park is just as you left it.' : refill ? 'Fresh flocks! One more geese and pigeons each.' : READY);
  rollStroller(rolled);
}
async function computerTurn() {
  const me = run;
  ui.busy = true;
  tell('Their turn', 'Watch your park up here.');
  await wait(900);
  if (me === run) attack(choose(game));
}
async function fly(bird, list, who, land, stale) {
  if (calm) { await wait(300); return list.forEach(land); }
  const { cell, at } = spots(who, list);
  sound.call(bird);
  if (bird === 'geese') setTimeout(() => stale() || sound.dive(), 900);
  await Anim.flight(bird, $('upF'), $('flF'), at, { onUp: who === 'me', cell, cancelled: stale, land: k => land(list[k]) });
}
async function ruin(t, mine) {
  scene = true;
  sound.ruined();
  await Anim.scene(THINGS[t].key, $('upF'), { whose: mine ? 'Your' : 'Their', still: calm });
  scene = false;
}
function reset() {
  run++;
  Anim.stop();
  $('upF').innerHTML = $('flF').innerHTML = '';
  Object.assign(ui, { bird: 'robin', dir: 0, aim: null, busy: false });
  game = newGame();
  store.saveGame(game);
  carryOn();
}

/* ---------- taps ---------- */
const duo = $('duo');
duo.addEventListener('pointerdown', e => { if (scene) { e.stopPropagation(); Anim.stop(); } }, true); // tap skips a scene
const drop = () => {
  const shot = { bird: ui.bird, at: ui.aim, dir: ui.dir };
  if (!ui.busy && game.turn === 'me' && canShoot(game, shot)) attack(shot);
};
const actions = {
  exit: () => leave(),
  mute() { settings.sound = !settings.sound; setSound(settings.sound); keep(); draw(); },
  turn() { ui.dir = (ui.dir + 1) % 4; draw(); },
  drop,
  shuf() { game.me.ps = scatter(); store.saveGame(game); draw(); },
  start() { if (ui.busy) return; openPark(game); store.saveGame(game); carryOn(); },
  again: reset,
};
duo.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.c) {
    const i = +b.dataset.c;
    if (ui.busy || game.phase !== 'play') return;
    if (ui.aim === i) return drop();
    if (canShoot(game, { bird: ui.bird, at: i })) { ui.aim = i; draw(); }
  } else if (b.dataset.w) {
    ui.bird = b.dataset.w;
    if (ui.aim != null && !canShoot(game, { bird: ui.bird, at: ui.aim })) ui.aim = null;
    tell('Your turn', BIRDS[ui.bird].d);
  } else actions[b.id]?.();
});
duo.addEventListener('keydown', e => {
  const c = e.target.dataset?.c, d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: W, ArrowUp: -W }[e.key];
  if (c && d) { e.preventDefault(); $('c' + (+c + d))?.focus(); }
});

/* ---------- setting up: drag to move, tap to turn ---------- */
let drag = null;
const cellAt = e => {
  const c = document.elementsFromPoint(e.clientX, e.clientY).find(n => n.dataset?.c);
  return c ? [c.dataset.c % W, Math.floor(c.dataset.c / W)] : null;
};
duo.addEventListener('pointerdown', e => {
  const el = e.target.closest('.set .pc'), c = el && !drag && cellAt(e);
  if (!c) return;
  e.preventDefault();
  const p = game.me.ps[el.dataset.p];
  drag = { el, p, from: { ...p }, dx: c[0] - p.x, dy: c[1] - p.y, moved: false, id: e.pointerId };
  el.setPointerCapture(e.pointerId);
  el.classList.add('drag');
});
duo.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const c = cellAt(e);
  if (!c) return;
  const { p, el } = drag, [w, h] = size(p);
  const x = Math.max(0, Math.min(W - w, c[0] - drag.dx)), y = Math.max(0, Math.min(H - h, c[1] - drag.dy));
  if (x === p.x && y === p.y) return;
  drag.moved = true;
  p.x = x;
  p.y = y;
  el.style.left = x * 100 / W + '%';
  el.style.top = y * 100 / H + '%';
  el.classList.toggle('bad', !fits(game.me.ps, p));
});
const lift = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const { p, from, moved } = drag;
  drag = null;
  if (!game.me.ps.includes(p)) return; // a new game or a shuffle came first
  if (!moved && e.type === 'pointerup') turnThing(game.me.ps, p);
  else if (!fits(game.me.ps, p)) Object.assign(p, from);
  store.saveGame(game);
  draw();
};
duo.addEventListener('pointerup', lift);
duo.addEventListener('pointercancel', lift);

/* ---------- page around the game ---------- */
const show = view => { settings.view = view; keep(); draw(); }, leave = () => show(homeView());
for (const v of ['tilt', 'flat', 'fill']) $('v-' + v).onclick = () => show(v);
addEventListener('keydown', e => { if (e.key === 'Escape' && settings.view === 'fill') leave(); });
$('new').onclick = reset;
$('walk').onclick = () => { settings.walk = !settings.walk; keep(); draw(); };
$('tri').innerHTML = [
  ['Robin', 'Every turn, as often as you like. One square, dead on target.', pat([12])],
  ['Geese in a V', 'Three droppings in a fixed V. Turn it to face any of four ways before you drop.', pat([13, 7, 17])],
  ['Pigeon swarm', 'Three droppings somewhere in a three by three patch. You pick the patch; the pigeons pick the squares.', pat([6, 13, 16], [6, 7, 8, 11, 12, 13, 16, 17, 18])],
].map(([h, p, s]) => `<div>${s}<h3>${h}</h3><p>${p}</p></div>`).join('');

setSound(settings.sound);
const saved = store.loadGame();
if (saved) { game = saved; carryOn({ resumed: true }); } else reset();
setUpInstall();
