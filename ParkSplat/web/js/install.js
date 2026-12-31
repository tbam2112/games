/* Offline play and installing. sw.js keeps a copy of the whole game on the device. */
const $ = id => document.getElementById(id);
export const installed = () => matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true;
const appleTouch = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function setUpInstall() {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) offline().catch(() => { /* plays online only */ });
  if (installed()) return;
  let offer = null; // Chrome and Edge hand us this when the game can be installed
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; $('install').hidden = false; });
  addEventListener('appinstalled', () => { $('install').hidden = true; });
  $('install').onclick = () => { offer?.prompt(); offer = null; $('install').hidden = true; };
  $('ioshint').hidden = !appleTouch(); // iPhones and iPads have no install button to offer
}
/* A new version downloads quietly while you play and takes over the next time the game is opened. */
async function offline() {
  const waiting = (await navigator.serviceWorker.getRegistration())?.waiting;
  if (waiting) {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    waiting.postMessage('take over');
  }
  const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  await reg.update(); // look for a new version now; browsers may put this off
}
