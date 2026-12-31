/* Draws the two halves. The upright half shows the sky, the message and your park; the flat half shows their park
   (or yours, while you set it up). Nothing here changes the game. */
import { FLOCKS, REFILL, THINGS, W, H, down, name, zone } from './rules.js';
import { T, art, bird, lawn, sky, speaker, spin, splat } from './art.js';

const $ = id => document.getElementById(id);
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const BIRDS = {
  robin: { n: 'Robin', art: 'robin', d: 'Robin: one dropping, right on the square.' },
  geese: { n: 'Geese', art: 'goose', d: 'Geese: three droppings in a V. Use the arrow to turn it.' },
  pigeons: { n: 'Pigeons', art: 'pigeon', d: 'Pigeons: three droppings, anywhere in the patch.' },
};
const pct = (n, of) => n * 100 / of + '%';

/* ---------- boards ---------- */
const turned = p => {
  const { w, h } = THINGS[p.t];
  return ['none', `translateX(${h / w * 100}%) rotate(90deg)`, 'translate(100%,100%) rotate(180deg)',
    `translateY(${w / h * 100}%) rotate(-90deg)`][p.r];
};
const thing = (p, i) => {
  const { w, h } = THINGS[p.t];
  return `<div class="pc" data-p="${i}" title="${T[p.t].n}" style="left:${pct(p.x, W)};top:${pct(p.y, H)};width:${pct(w, W)};height:${pct(h, H)};transform:${turned(p)}">${art(p.t)}</div>`;
};
function board(game, ui, who, can) {
  const side = game[who], theirs = who === 'foe';
  const things = side.ps.map((p, i) => !theirs || down(side, p) || game.phase === 'end' ? thing(p, i) : '').join('');
  const aimed = can && ui.aim != null ? zone(ui.bird, ui.aim, ui.dir) : [];
  let cells = '';
  for (let i = 0; i < W * H; i++) {
    const cls = can && i === ui.aim ? ' aim' : aimed.includes(i) ? ' zone' : '';
    cells += `<button class="cell${cls}" data-c="${i}" ${can ? `id="c${i}"` : 'disabled'} aria-label="${name(i)}${side.mk[i] ? ', ' + side.mk[i] : ''}"></button>`;
  }
  const marks = Object.entries(side.mk).map(([i, m]) =>
    `<div class="mk" data-k="${who + i}" style="left:${pct(i % W, W)};top:${pct(Math.floor(i / W), H)}">${splat(m === 'hit', +i)}</div>`).join('');
  return `<div class="board">${lawn(theirs)}<div class="cells">${cells}</div>${things}${marks}</div>`;
}
const grid = (game, ui, who, can) =>
  `<div class="cols">${[...'ABCDEFGHIJ'].map(x => `<b>${x}</b>`).join('')}</div>` +
  `<div class="rowwrap"><div class="rows">${[1, 2, 3, 4, 5, 6].map(x => `<b>${x}</b>`).join('')}</div>${board(game, ui, who, can)}</div>`;

/* ---------- upright half ---------- */
const hiding = foe => `<ul class="todo" aria-label="Still hiding: ${foe.ps.filter(p => !down(foe, p)).length}">${foe.ps.map(p =>
  `<li class="${down(foe, p) ? 'got' : ''}" style="--n:${THINGS[p.t].w}" title="${T[p.t].n}">${art(p.t)}</li>`).join('')}</ul>`;
const upright = (game, ui, settings) => sky() +
  `<h2 class="say" role="status">${ui.say}<span class="sub">${ui.sub}</span></h2>` +
  `<button class="mute" id="mute" aria-label="Sound" aria-pressed="${settings.sound}">${speaker(settings.sound)}</button>` +
  (game.phase === 'set' ? '' :
    `<div class="mini me ${game.turn === 'foe' && game.phase === 'play' ? 'under' : ''}"><p class="tag">Your park</p>${grid(game, ui, 'me', false)}</div>` +
    `<div class="hid"><p class="tag">Still hiding in theirs</p>${hiding(game.foe)}</div>`);

/* ---------- strip under the flat half ---------- */
function birdButtons(game, ui) {
  const left = game.n % REFILL ? 'in ' + (REFILL - game.n % REFILL) : 'now';
  const buttons = Object.entries(BIRDS).map(([k, b]) => {
    const flock = FLOCKS.includes(k), n = flock ? game.me.sp[k] : 1;
    return `<button class="bd ${n ? '' : 'out'}" id="w-${k}" data-w="${k}" aria-label="${b.n}" aria-pressed="${ui.bird === k}" ${ui.busy || !n ? 'disabled' : ''}>` +
      `${bird(b.art).replace('class="wing"', '')}<span class="nm">${b.n}</span>${flock ? `<small>${n ? '×' + n : left}</small>` : ''}</button>`;
  }).join('');
  return buttons + (ui.bird === 'geese' ? `<button id="turn" aria-label="Turn the V" ${ui.busy ? 'disabled' : ''}>${spin}</button>` : '') +
    `<button class="go" id="drop" ${ui.busy || ui.aim == null ? 'disabled' : ''}>Drop</button>`;
}
function strip(game, ui, settings) {
  const exit = settings.view === 'fill' ? '<button id="exit">Exit</button>' : '';
  const html = game.phase === 'set' ? '<button id="shuf">Shuffle</button><button class="go" id="start">Open the park</button>'
    : game.phase === 'end' ? `<p>${game.win ? 'Their park is a mess' : 'Better luck next picnic'}</p><button class="go" id="again">Play again</button>`
      : birdButtons(game, ui);
  return html.replace('<button class="go"', exit + '<button class="go"');
}

/* ---------- everything ---------- */
const pops = new Map(); // splats still bouncing, so a redraw doesn't cut them short
export const pop = (who, i) => pops.set(who + i, performance.now());

export function draw(game, ui, settings) {
  const focus = document.activeElement?.id, set = game.phase === 'set', can = game.phase === 'play' && game.turn === 'me' && !ui.busy;
  $('upV').innerHTML = upright(game, ui, settings);
  const who = set ? 'me' : 'foe';
  $('flV').innerHTML = `<div class="ground ${who} ${can ? 'can' : ''} ${set ? 'set' : ''}">${grid(game, ui, who, can)}<div class="strip">${strip(game, ui, settings)}</div></div>`;
  for (const v of ['tilt', 'flat', 'fill']) $('v-' + v).ariaPressed = settings.view === v;
  $('walk').ariaPressed = settings.walk;
  $('duo').classList.toggle('tilt', settings.view === 'tilt');
  document.body.classList.toggle('fill', settings.view === 'fill');
  if (!calm) for (const [k, t0] of pops) {
    const age = performance.now() - t0;
    if (age > 500) pops.delete(k);
    else for (const m of document.querySelectorAll(`[data-k="${k}"]`))
      m.animate([{ transform: 'scale(.2,.1)' }, { transform: 'scale(1.5,1.15)', offset: .3 }, { transform: 'scale(.88,1.1)', offset: .6 }, { transform: 'none' }],
        { duration: 480, easing: 'ease-out' }).currentTime = age;
  }
  if (focus && document.activeElement?.id !== focus) $(focus)?.focus({ preventScroll: true });
}
/* my stroller rolls from where it was to where it is now */
export function rollStroller(from) {
  if (calm || !from) return;
  document.querySelector('.me .pc[data-p="4"]')?.animate([{ left: pct(from.x, W), top: pct(from.y, H) }, {}], { duration: 600, easing: 'ease-in-out' });
}
/* middle of each square, in pixels of the half it is on, for the birds to aim at */
export function spots(who, list) {
  const bd = $(who === 'me' ? 'upV' : 'flV').querySelector('.board'), cell = bd.clientWidth / W;
  let x = 0, y = 0;
  for (let e = bd; e && !e.classList.contains('view'); e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
  return { cell, at: list.map(i => ({ x: x + (i % W + .5) * cell, y: y + (Math.floor(i / W) + .5) * cell })) };
}
