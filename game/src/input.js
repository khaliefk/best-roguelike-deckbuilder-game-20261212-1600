// Mouse + keyboard. Clicks resolve against the hitboxes render.js
// rebuilt this frame; keys mirror every important button.

import { hits } from './render.js';
import { ensureAudio } from './audio.js';

export function attachInput(canvas, view, dispatch) {
  const toGame = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * 1280 / rect.width,
      y: (ev.clientY - rect.top) * 720 / rect.height,
    };
  };
  canvas.addEventListener('mousemove', (ev) => {
    const p = toGame(ev);
    view.mx = p.x; view.my = p.y;
  });
  canvas.addEventListener('mousedown', (ev) => {
    ensureAudio();
    const p = toGame(ev);
    view.mx = p.x; view.my = p.y;
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        dispatch(h.action, h.data);
        return;
      }
    }
    dispatch('background', null);
  });
  window.addEventListener('keydown', (ev) => {
    ensureAudio();
    const key = ev.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown'].includes(key)) ev.preventDefault();
    dispatch('key', key);
  });
}
