// KEEP THE LAST BEAM — a lighthouse roguelike deckbuilder.
// The beam sweeps one lane each turn; cards aimed into its light deal
// double damage. Climb 13 floors of storm, elites, shops and rests,
// and put the Mother of Storms down before dawn.

import {
  createGame, startRun, enterNode, playCard, endTurn, needsTarget,
  chooseReward, buyShopCard, buyShopRelic, buyShopHeal, leaveToMap,
  restHeal, openPicker, pickCard, chooseEvent, tickFx, say,
} from './world.js';
import { nodeById } from './mapgen.js';
import { CARDS } from './cards.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { playSfx } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 900000 + 100000);
const shot = params.get('shot');
const g = createGame(seed);
const view = { mx: -100, my: -100 };
if (shot) {
  stageShot(g, shot);
  g.time = 2.4; // frozen, readable frame for the camera
}

function newRun() {
  startRun(g, Date.now() % 900000 + 100000);
}

function tryPlayCard(i) {
  const c = g.combat;
  if (!c || g.screen !== 'combat') return;
  const card = c.hand[i];
  if (!card) return;
  if (CARDS[card.id].cost > c.energy) {
    say(g, 'Not enough Energy for that card.');
    g.sfx.push('deny');
    return;
  }
  const alive = c.enemies.filter((e) => !e.dead);
  if (needsTarget(card) && alive.length > 1) {
    g.selected = g.selected === i ? null : i;
    g.sfx.push('card');
    return;
  }
  playCard(g, i, c.enemies.indexOf(alive[0]));
}

function dispatch(action, data) {
  if (action === 'key') return onKey(data);
  if (g.paused && action !== 'pause') return;
  if (g.showDeck && action !== 'deck') return;
  switch (action) {
    case 'start': startRun(g, g.seed); break;
    case 'restart': newRun(); break;
    case 'node': {
      const node = nodeById(g.floors, data);
      if (node) enterNode(g, node);
      break;
    }
    case 'card': tryPlayCard(data); break;
    case 'enemy':
      if (g.selected !== null) playCard(g, g.selected, data);
      break;
    case 'endturn': endTurn(g); break;
    case 'reward': chooseReward(g, data); break;
    case 'shopcard': buyShopCard(g, data); break;
    case 'shoprelic': buyShopRelic(g); break;
    case 'shopheal': buyShopHeal(g); break;
    case 'shopremove': openPicker(g, 'remove'); break;
    case 'leave': leaveToMap(g); break;
    case 'restheal': restHeal(g); break;
    case 'restupgrade': openPicker(g, 'upgrade'); break;
    case 'event': chooseEvent(g, data); break;
    case 'pick': pickCard(g, data); break;
    case 'pickcancel':
      g.screen = g.picker?.kind === 'remove' ? 'shop' : 'rest';
      g.picker = null;
      break;
    case 'deck': g.showDeck = !g.showDeck; break;
    case 'mute': g.muted = !g.muted; say(g, g.muted ? 'Sound off.' : 'Sound on.'); break;
    case 'pause': g.paused = !g.paused; break;
    case 'background':
      if (g.selected !== null) g.selected = null;
      break;
  }
}

function onKey(key) {
  if (key === 'm') { g.muted = !g.muted; return; }
  if (key === 'escape' || key === 'p') {
    if (g.showDeck) { g.showDeck = false; return; }
    if (g.selected !== null && key === 'escape') { g.selected = null; return; }
    if (g.screen !== 'title') g.paused = !g.paused;
    return;
  }
  if (g.paused || g.showDeck) return;
  if (key === 'd' && g.screen !== 'title') { g.showDeck = true; return; }
  if (g.screen === 'title' && (key === 'enter' || key === ' ')) { startRun(g, g.seed); return; }
  if (g.screen === 'end' && (key === 'r' || key === 'enter')) { newRun(); return; }
  if (g.screen === 'combat') {
    if (key === 'e' || key === ' ') { endTurn(g); return; }
    const n = Number(key);
    if (n >= 1 && n <= 9) {
      if (g.selected !== null && n <= g.combat.enemies.length && !g.combat.enemies[n - 1].dead) {
        playCard(g, g.selected, n - 1);
      } else tryPlayCard(n - 1);
    }
    return;
  }
  if (g.screen === 'reward') {
    const n = Number(key);
    if (n >= 1 && n <= 3) chooseReward(g, n - 1);
    if (key === 's') chooseReward(g, null);
    return;
  }
  if (g.screen === 'event') {
    const n = Number(key);
    if (n >= 1 && n <= 3) chooseEvent(g, n - 1);
  }
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
attachInput(canvas, view, dispatch);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot && !g.paused) tickFx(g, dt);
  while (g.sfx.length) playSfx(g.sfx.shift(), g.muted);
  render(ctx, g, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: lets the headless driver read state and click by action.
window.__KEEPER = { game: g, dispatch, view };
