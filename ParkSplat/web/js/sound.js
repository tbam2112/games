/* Placeholder sounds: short synthesised beeps. */
let audio, on = true;
export const setSound = value => { on = value; };

function beep(from, to, secs, type = 'sine', volume = .12) {
  if (!on) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + secs);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(.001, t + secs);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(t + secs);
  } catch { /* no audio here: play on in silence */ }
}
const CALL = { robin: [900, 1300, .25, 'triangle'], geese: [330, 220, .3, 'sawtooth'], pigeons: [260, 200, .3, 'triangle'] };
export const sound = {
  call: bird => beep(...CALL[bird], .07),
  dive: () => beep(1000, 240, 1.1, 'sine', .04),
  hit: () => { beep(420, 70, .22, 'square', .08); beep(160, 50, .3); },
  miss: () => beep(200, 70, .14),
  ruined: () => beep(500, 140, .5, 'triangle', .08),
};
