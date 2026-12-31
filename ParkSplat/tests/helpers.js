/* repeatable "random" numbers */
export const seeded = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
/* a fixed layout: picnic A1-B2, bench D1-F1, cart A4-B4, dog D4-E4, stroller E6-F6 */
export const layout = () => [
  { t: 0, x: 0, y: 0, r: 0 }, { t: 1, x: 3, y: 0, r: 0 }, { t: 2, x: 0, y: 3, r: 0 }, { t: 3, x: 3, y: 3, r: 0 }, { t: 4, x: 4, y: 5, r: 0 },
];
export const at = label => 'ABCDEFGHIJ'.indexOf(label[0]) + 10 * (label.slice(1) - 1);
