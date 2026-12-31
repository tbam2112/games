/* Keeps the game in progress and the settings on this device. If storage is blocked or full, the game still plays;
   it just won't be remembered. */
import { isGame } from './rules.js';

const VERSION = 1, GAME = 'park-splat.game', SETTINGS = 'park-splat.settings';
export const VIEWS = ['tilt', 'flat', 'fill'];

export function createStore(box = safeBox()) {
  const read = key => { try { return JSON.parse(box.getItem(key)); } catch { return null; } };
  const write = (key, value) => { try { box.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
  return {
    saveGame: game => write(GAME, { v: VERSION, game }),
    loadGame() {
      const saved = read(GAME);
      try { return saved?.v === VERSION && isGame(saved.game) ? saved.game : null; } catch { return null; }
    },
    saveSettings: s => write(SETTINGS, s),
    loadSettings() {
      const s = read(SETTINGS) ?? {}, out = {};
      for (const k of ['sound', 'walk']) if (typeof s[k] === 'boolean') out[k] = s[k];
      if (VIEWS.includes(s.view)) out.view = s.view;
      return out;
    },
  };
}
/* merely touching localStorage can throw when it is blocked */
function safeBox() { try { return globalThis.localStorage; } catch { return undefined; } }
