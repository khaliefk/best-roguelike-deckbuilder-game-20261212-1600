// Deterministic staged scenes for screenshots (?shot=cover|map|reward|end).
// Each stages the real game state mid-run so the renders are honest.

import { makeCard } from './cards.js';
import { startRun, startCombat, gainRelic, endRun } from './world.js';
import { nodeById } from './mapgen.js';

export function stageShot(g, name) {
  startRun(g, g.seed);
  g.hp = 58; g.gold = 143;
  gainRelic(g, 'stormglass');
  gainRelic(g, 'iron-wick');
  gainRelic(g, 'gull-feather');
  // A grown deck, as it looks mid-climb.
  for (const id of ['oil-flare', 'beam-lance', 'storm-hook', 'sandbag-wall',
    'signal-rocket', 'polish-lens', 'rope-trick', 'harpoon-cast']) {
    g.deck.push(makeCard(id));
  }
  g.deck[0].up = true;
  // Walk the chart partway so the map shows a real route.
  let node = g.floors[0][1] || g.floors[0][0];
  for (let step = 0; step < 5; step++) {
    node.visited = true;
    g.currentId = node.id;
    g.floor = node.floor + 1;
    const next = node.next.map((id) => nodeById(g.floors, id)).filter(Boolean);
    if (!next.length) break;
    node = next[Math.min(1, next.length - 1)];
  }
  g.stats = { kills: 9, turns: 31, cards: 64, damage: 512, floors: 5, elites: 1 };

  if (name === 'map') {
    g.screen = 'map';
    g.message = ''; g.msgT = 0;
    return;
  }
  if (name === 'end') {
    g.hp = 34; g.gold = 212; g.floor = 13;
    g.stats = { kills: 21, turns: 58, cards: 121, damage: 1480, floors: 12, elites: 2 };
    endRun(g, true);
    g.bannerT = 0; g.msgT = 0;
    return;
  }
  // cover + reward share a staged elite fight on floor 6.
  g.floor = 6;
  startCombat(g, 'elite');
  const c = g.combat;
  // Captain Squall centre lane in the beam, a Gale Hound flanking left.
  c.enemies[0].id = 'squall-captain';
  c.enemies[0].name = 'Captain Squall';
  c.enemies[0].art = 'captain';
  c.enemies[0].lane = 1;
  c.enemies[0].hp = 64; c.enemies[0].maxHp = 105;
  c.enemies[0].vuln = 2;
  c.enemies[0].intent = { kind: 'attack', dmg: 13 };
  c.enemies.push({
    id: 'gale-hound', name: 'Gale Hound', art: 'hound', scale: 0.9,
    elite: false, boss: false, hp: 27, maxHp: 38, block: 0, str: 2,
    weak: 1, vuln: 0, salt: 3, lane: 0, moveIdx: 0,
    intent: { kind: 'attack', dmg: 7, hits: 2 }, hitT: 0, dead: false, enraged: false,
  });
  c.beamLane = 1;
  c.turn = 3;
  c.energy = 3;
  c.playerBlock = 9;
  c.playerStr = 1;
  c.hand = ['beam-lance', 'storm-hook', 'sandbag-wall', 'oil-flare', 'slew-the-beam']
    .map((id, i) => makeCard(id, i === 0));
  c.drawPile = g.deck.slice(0, 8).map((card) => ({ ...card }));
  c.discard = g.deck.slice(8, 15).map((card) => ({ ...card }));
  g.floaters = [
    { text: '-22 BEAM!', color: '#ffd35c', lane: 1, side: 'enemy', big: true, t: 0.52, life: 1.15 },
  ];
  g.banner = ''; g.bannerT = 0;
  g.message = 'Captain Squall stands in the beam — Beam Lance hits TRIPLE.';
  g.msgT = 99;
  if (name === 'reward') {
    g.reward = { cards: ['twin-lamps', 'dawn-breaker', 'second-wick'], gold: 58, relic: 'salt-heart', kind: 'elite' };
    g.screen = 'reward';
    g.msgT = 0; g.floaters = [];
  }
}
