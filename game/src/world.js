// Run and combat logic, no DOM: the browser renders this state and the
// headless tests drive whole runs through the same functions.
//
// The twist: the lighthouse BEAM lights one of three lanes and sweeps
// to the next lane every turn. Attack cards aimed into the beam deal
// DOUBLE damage. Cards rotate the beam or drag enemies into it, so
// every turn is a small puzzle of timing, lane and intent.

import { makeRng } from './random.js';
import { CARDS, RELICS, makeCard, cardFx, starterDeck, rewardPool } from './cards.js';
import { ENEMIES, encounterFor } from './enemies.js';
import { generateMap, nodeById } from './mapgen.js';

export function createGame(seed = 1) {
  const g = {
    seed, screen: 'title', paused: false, muted: false, showDeck: false,
    hp: 72, maxHp: 72, gold: 99, deck: starterDeck(), relics: [],
    floors: null, currentId: null, floor: 0,
    combat: null, reward: null, shop: null, event: null, picker: null,
    selected: null, message: '', msgT: 0, banner: '', bannerT: 0,
    floaters: [], particles: [], shake: 0, sfx: [],
    stats: { kills: 0, turns: 0, cards: 0, damage: 0, floors: 0, elites: 0 },
    endInfo: null, time: 0,
  };
  g.rng = makeRng(seed);
  return g;
}

export function startRun(g, seed) {
  if (seed !== undefined) g.seed = seed;
  g.rng = makeRng(g.seed);
  g.hp = 72; g.maxHp = 72; g.gold = 99;
  g.deck = starterDeck(); g.relics = [];
  g.floors = generateMap(g.rng);
  g.currentId = null; g.floor = 0;
  g.combat = null; g.reward = null; g.shop = null; g.event = null; g.picker = null;
  g.selected = null; g.endInfo = null; g.showDeck = false; g.paused = false;
  g.stats = { kills: 0, turns: 0, cards: 0, damage: 0, floors: 0, elites: 0 };
  g.screen = 'map';
  say(g, 'Climb the rock. Keep the light burning.');
  return g;
}

export function say(g, text) { g.message = text; g.msgT = 4; }
export function banner(g, text) { g.banner = text; g.bannerT = 1.6; }
function floater(g, text, color, lane = 1, side = 'enemy', big = false) {
  g.floaters.push({ text, color, lane, side, big, t: 0, life: 1.15 });
}
function burst(g, lane, color, n = 14, side = 'enemy') {
  for (let i = 0; i < n; i++) {
    g.particles.push({ lane, side, color, t: 0, life: 0.5 + g.rng() * 0.5,
      dx: (g.rng() - 0.5) * 220, dy: -40 - g.rng() * 160, r: 2 + g.rng() * 4 });
  }
}
export function hasRelic(g, id) { return g.relics.includes(id); }
export function gainRelic(g, id) {
  if (!id || hasRelic(g, id)) return;
  g.relics.push(id);
  if (id === 'keepers-key') { g.maxHp += 12; g.hp = Math.min(g.maxHp, g.hp + 12); }
  say(g, `Relic gained: ${RELICS[id].name} — ${RELICS[id].desc}`);
  g.sfx.push('relic');
}
function randomRelic(g) {
  const pool = Object.keys(RELICS).filter((id) => !hasRelic(g, id));
  return pool.length ? g.rng.pick(pool) : null;
}
export function gainGold(g, n) {
  const total = Math.round(n * (hasRelic(g, 'drowned-compass') ? 1.25 : 1));
  g.gold += total;
  return total;
}

export function availableNodes(g) {
  if (!g.floors) return [];
  if (!g.currentId) return g.floors[0];
  const cur = nodeById(g.floors, g.currentId);
  return cur ? cur.next.map((id) => nodeById(g.floors, id)).filter(Boolean) : [];
}

export function enterNode(g, node) {
  node.visited = true;
  g.currentId = node.id;
  g.floor = node.floor + 1;
  g.stats.floors = Math.max(g.stats.floors, node.floor);
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(g, node.type);
  } else if (node.type === 'rest') {
    g.screen = 'rest';
    say(g, 'A sheltered ledge. The lamp burns low and steady.');
  } else if (node.type === 'shop') {
    openShop(g);
  } else if (node.type === 'event') {
    openEvent(g);
  }
}

function makeEnemy(g, id, lane) {
  const def = ENEMIES[id];
  const scale = 1 + Math.max(0, g.floor - 1) * 0.03;
  const hp = Math.round(def.hp * (def.boss || def.elite ? 1 : scale) * (0.92 + g.rng() * 0.16));
  const e = {
    id, name: def.name, art: def.art, scale: def.scale, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, str: 0, weak: 0, vuln: 0, salt: 0, lane,
    moveIdx: g.rng.int(def.moves.length), intent: null, hitT: 0, dead: false, enraged: false,
  };
  e.intent = def.moves[e.moveIdx];
  return e;
}

export function startCombat(g, kind) {
  const ids = encounterFor(g.rng, g.floor, kind);
  const lanes = ids.length === 1 ? [1] : ids.length === 2 ? [0, 2] : [0, 1, 2];
  const drawPile = g.rng.shuffle(g.deck.map((c) => ({ ...c })));
  g.combat = {
    kind, enemies: ids.map((id, i) => makeEnemy(g, id, lanes[i])),
    drawPile, hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, turn: 0, beamLane: 1,
    playerBlock: 0, playerStr: 0, playerWeak: 0, playerVuln: 0,
    powers: {}, over: false,
  };
  if (hasRelic(g, 'stormglass')) g.combat.playerBlock += 8;
  if (hasRelic(g, 'brass-bell')) g.combat.enemies.forEach((e) => { e.weak += 1; });
  g.screen = 'combat';
  g.selected = null;
  banner(g, kind === 'boss' ? 'THE MOTHER OF STORMS' : kind === 'elite' ? 'ELITE STORM' : 'STORM ATTACK');
  g.sfx.push(kind === 'boss' ? 'boss' : 'fight');
  beginPlayerTurn(g, true);
}

export function beamLights(g, lane) {
  const c = g.combat;
  if (!c) return false;
  return c.powers.twin ? true : c.beamLane === lane;
}

function drawCards(g, n) {
  const c = g.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = g.rng.shuffle(c.discard);
      c.discard = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

function beginPlayerTurn(g, first = false) {
  const c = g.combat;
  c.turn++;
  g.stats.turns++;
  if (!first) {
    c.playerBlock = 0;
    c.beamLane = (c.beamLane + 1) % 3;
    floater(g, 'BEAM SWEEPS', '#ffd35c', c.beamLane, 'enemy', true);
    g.sfx.push('beam');
  }
  if (c.powers.block) c.playerBlock += c.powers.block;
  c.energy = c.maxEnergy + (c.powers.energy ? 1 : 0) +
    (first && hasRelic(g, 'lens-polish') ? 1 : 0);
  const draw = 5 + (c.powers.draw ? 1 : 0) + (first && hasRelic(g, 'gull-feather') ? 1 : 0);
  drawCards(g, draw);
  g.selected = null;
}

export function needsTarget(card) {
  const fx = cardFx(card);
  return CARDS[card.id].type === 'attack' && !fx.all ||
    (!!fx.weak && !fx.all && CARDS[card.id].type !== 'skill') ||
    (card.id === 'rope-trick');
}

function damageEnemy(g, enemy, raw, fx) {
  const c = g.combat;
  let dmg = raw + c.playerStr;
  if (c.playerWeak > 0) dmg = Math.floor(dmg * 0.75);
  const inBeam = beamLights(g, enemy.lane);
  if (inBeam) {
    dmg = dmg * (fx.beamMult || 2) + (hasRelic(g, 'iron-wick') ? 3 : 0);
  }
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  enemy.hitT = 0.35;
  g.stats.damage += dealt;
  floater(g, inBeam ? `-${dealt} BEAM!` : `-${dealt}`,
    inBeam ? '#ffd35c' : '#ffffff', enemy.lane, 'enemy', inBeam || dealt >= 18);
  burst(g, enemy.lane, inBeam ? '#ffd35c' : '#9fd8ff', inBeam ? 22 : 12);
  g.shake = Math.max(g.shake, inBeam ? 7 : 3);
  g.sfx.push(inBeam ? 'beamhit' : 'hit');
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    g.stats.kills++;
    floater(g, 'DOWN!', '#8ce68c', enemy.lane, 'enemy', true);
    burst(g, enemy.lane, '#8ce68c', 26);
    g.sfx.push('kill');
  }
  if (enemy.boss && !enemy.enraged && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.str += 3;
    banner(g, 'THE STORM ENRAGES');
    floater(g, 'STR +3', '#ff7a6b', enemy.lane, 'enemy', true);
  }
  return dealt;
}

export function playCard(g, handIdx, targetIdx = null) {
  const c = g.combat;
  if (!c || c.over || g.screen !== 'combat') return false;
  const card = c.hand[handIdx];
  if (!card) return false;
  const def = CARDS[card.id];
  if (def.cost > c.energy) { say(g, 'Not enough Energy.'); g.sfx.push('deny'); return false; }
  const alive = c.enemies.filter((e) => !e.dead);
  let target = targetIdx !== null ? c.enemies[targetIdx] : alive[0];
  if (needsTarget(card) && (!target || target.dead)) return false;
  const fx = cardFx(card);
  c.energy -= def.cost;
  c.hand.splice(handIdx, 1);
  g.stats.cards++;
  g.selected = null;
  g.sfx.push(def.type === 'power' ? 'power' : 'card');

  if (fx.pullToBeam && target) {
    target.lane = c.beamLane;
    floater(g, 'INTO THE BEAM!', '#ffd35c', target.lane, 'enemy', true);
  }
  if (fx.beam) {
    c.beamLane = (c.beamLane + fx.beam) % 3;
    floater(g, 'BEAM SLEWED', '#ffd35c', c.beamLane, 'enemy', true);
    g.sfx.push('beam');
  }
  if (fx.block) {
    c.playerBlock += fx.block;
    floater(g, `+${fx.block} BLOCK`, '#9fd8ff', 0, 'player');
    g.sfx.push('block');
  }
  if (fx.str) {
    c.playerStr += fx.str;
    floater(g, `STR +${fx.str}`, '#ffb35c', 0, 'player', true);
  }
  if (fx.heal) {
    g.hp = Math.min(g.maxHp, g.hp + fx.heal);
    floater(g, `+${fx.heal} HP`, '#8ce68c', 0, 'player', true);
    g.sfx.push('heal');
  }
  if (fx.energy) c.energy += fx.energy;
  if (fx.power) {
    if (fx.power === 'block') c.powers.block = fx.powerAmt || 5;
    else if (fx.power === 'dynamo') c.powers.dynamo = fx.powerAmt || 2;
    else c.powers[fx.power] = true;
    banner(g, def.name.toUpperCase());
  }
  const targets = fx.all ? alive : (target ? [target] : []);
  for (const e of targets) {
    if (fx.vuln) { e.vuln += fx.vuln; floater(g, `VULN ${e.vuln}`, '#ff9de2', e.lane); }
    if (fx.weak) { e.weak += fx.weak; floater(g, `WEAK ${e.weak}`, '#c3a6ff', e.lane); }
    if (fx.salt) { e.salt += fx.salt; floater(g, `SALT ${e.salt}`, '#b8f0e0', e.lane); }
  }
  if (fx.dmg || fx.dmgFromBlock) {
    const base = fx.dmgFromBlock ? c.playerBlock + fx.dmgFromBlock : fx.dmg;
    const hits = fx.hits || 1;
    for (const e of targets) {
      for (let h = 0; h < hits && !e.dead; h++) damageEnemy(g, e, base, fx);
    }
    if (c.powers.dynamo) c.playerBlock += c.powers.dynamo;
  }
  if (fx.draw) drawCards(g, fx.draw);
  if (fx.exhaust || def.type === 'power') c.exhaust.push(card);
  else c.discard.push(card);
  checkCombatEnd(g);
  return true;
}

function checkCombatEnd(g) {
  const c = g.combat;
  if (!c || c.over) return;
  if (g.hp <= 0) { c.over = true; endRun(g, false); return; }
  if (c.enemies.every((e) => e.dead)) {
    c.over = true;
    winCombat(g);
  }
}

function winCombat(g) {
  const c = g.combat;
  if (hasRelic(g, 'salt-heart')) g.hp = Math.min(g.maxHp, g.hp + 4);
  const baseGold = c.kind === 'boss' ? 0 : c.kind === 'elite' ? g.rng.range(45, 65)
    : g.rng.range(16, 30) + g.floor;
  const gold = baseGold ? gainGold(g, baseGold) : 0;
  g.sfx.push('win');
  if (c.kind === 'boss') { endRun(g, true); return; }
  if (c.kind === 'elite') g.stats.elites++;
  g.reward = {
    cards: rewardPool(g.rng, 3), gold,
    relic: c.kind === 'elite' ? randomRelic(g) : null, kind: c.kind,
  };
  g.screen = 'reward';
  g.floaters = [];
  banner(g, 'STORM BROKEN');
}

export function chooseReward(g, idx) {
  if (!g.reward) return;
  if (idx !== null && g.reward.cards[idx]) {
    const id = g.reward.cards[idx];
    g.deck.push(makeCard(id));
    say(g, `Added ${CARDS[id].name} to your deck (${g.deck.length} cards).`);
    g.sfx.push('card');
  } else {
    say(g, 'You leave the salvage and climb on.');
  }
  if (g.reward.relic) gainRelic(g, g.reward.relic);
  g.reward = null;
  g.combat = null;
  g.screen = 'map';
}

export function endTurn(g) {
  const c = g.combat;
  if (!c || c.over || g.screen !== 'combat') return;
  g.selected = null;
  c.discard.push(...c.hand);
  c.hand = [];
  g.sfx.push('endturn');
  // Enemies act on the intents the keeper was shown.
  for (const e of c.enemies) {
    if (e.dead) continue;
    if (e.salt > 0) {
      e.hp -= e.salt;
      floater(g, `SALT -${e.salt}`, '#b8f0e0', e.lane);
      e.salt = Math.max(0, e.salt - 1);
      if (e.hp <= 0) {
        e.dead = true; g.stats.kills++;
        floater(g, 'DOWN!', '#8ce68c', e.lane, 'enemy', true);
        continue;
      }
    }
    e.block = 0;
    const move = e.intent;
    if (move.kind === 'attack') {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        let dmg = move.dmg + e.str + (g.floor >= 10 && !e.boss ? 1 : 0);
        if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
        if (c.playerVuln > 0) dmg = Math.floor(dmg * 1.5);
        const blocked = Math.min(c.playerBlock, dmg);
        c.playerBlock -= blocked;
        const dealt = dmg - blocked;
        g.hp -= dealt;
        floater(g, dealt > 0 ? `-${dealt}` : 'BLOCKED', dealt > 0 ? '#ff7a6b' : '#9fd8ff',
          0, 'player', dealt >= 14);
        g.shake = Math.max(g.shake, dealt > 0 ? 6 : 2);
        g.sfx.push(dealt > 0 ? 'hurt' : 'block');
        if (g.hp <= 0) break;
      }
    } else if (move.kind === 'block') {
      e.block += move.block;
      floater(g, `+${move.block} BLOCK`, '#9fd8ff', e.lane);
    } else if (move.kind === 'buff') {
      e.str += move.str;
      floater(g, `STR +${move.str}`, '#ffb35c', e.lane, 'enemy', true);
    } else if (move.kind === 'debuff') {
      if (move.weak) { c.playerWeak += move.weak; floater(g, `WEAK ${c.playerWeak}`, '#c3a6ff', 0, 'player'); }
      if (move.vuln) { c.playerVuln += move.vuln; floater(g, `VULN ${c.playerVuln}`, '#ff9de2', 0, 'player'); }
    }
    if (g.hp <= 0) break;
    // Next intent: walk the pattern, never repeat a pure buff twice.
    const moves = ENEMIES[e.id].moves;
    e.moveIdx = (e.moveIdx + 1) % moves.length;
    if (moves[e.moveIdx].kind === 'buff' && move.kind === 'buff') {
      e.moveIdx = (e.moveIdx + 1) % moves.length;
    }
    e.intent = moves[e.moveIdx];
  }
  for (const e of c.enemies) {
    e.weak = Math.max(0, e.weak - 1);
    e.vuln = Math.max(0, e.vuln - 1);
  }
  c.playerWeak = Math.max(0, c.playerWeak - 1);
  c.playerVuln = Math.max(0, c.playerVuln - 1);
  if (g.hp <= 0) { c.over = true; endRun(g, false); return; }
  checkCombatEnd(g);
  if (!c.over) beginPlayerTurn(g);
}

// ---- shop / rest / event ----

export function openShop(g) {
  const price = { common: 48, uncommon: 78, rare: 135 };
  g.shop = {
    cards: rewardPool(g.rng, 4).map((id) => ({
      id, price: price[CARDS[id].rarity] + g.rng.range(-6, 10), sold: false })),
    relic: randomRelic(g), relicPrice: 155, relicSold: false,
    healPrice: 55, removePrice: 75,
  };
  g.screen = 'shop';
  say(g, 'A salvage skiff rides the swell below the rocks.');
}
export function buyShopCard(g, i) {
  const item = g.shop?.cards[i];
  if (!item || item.sold) return false;
  if (g.gold < item.price) { say(g, 'Not enough gold.'); g.sfx.push('deny'); return false; }
  g.gold -= item.price; item.sold = true;
  g.deck.push(makeCard(item.id));
  say(g, `Bought ${CARDS[item.id].name}. Deck: ${g.deck.length} cards.`);
  g.sfx.push('coin');
  return true;
}
export function buyShopRelic(g) {
  const s = g.shop;
  if (!s || !s.relic || s.relicSold) return false;
  if (g.gold < s.relicPrice) { say(g, 'Not enough gold.'); g.sfx.push('deny'); return false; }
  g.gold -= s.relicPrice; s.relicSold = true;
  gainRelic(g, s.relic);
  g.sfx.push('coin');
  return true;
}
export function buyShopHeal(g) {
  const s = g.shop;
  if (!s || g.gold < s.healPrice || g.hp >= g.maxHp) { g.sfx.push('deny'); return false; }
  g.gold -= s.healPrice;
  g.hp = Math.min(g.maxHp, g.hp + 22);
  say(g, 'Hot soup, dry socks. +22 HP.');
  g.sfx.push('heal');
  return true;
}
export function leaveToMap(g) {
  g.shop = null; g.event = null; g.picker = null;
  g.screen = 'map';
}

export function restHeal(g) {
  const amount = Math.round(g.maxHp * 0.35);
  g.hp = Math.min(g.maxHp, g.hp + amount);
  say(g, `You sleep beside the lamp. +${amount} HP.`);
  g.sfx.push('heal');
  leaveToMap(g);
}
export function openPicker(g, kind) {
  g.picker = { kind };
  g.screen = 'picker';
}
export function pickCard(g, deckIdx) {
  const card = g.deck[deckIdx];
  if (!card || !g.picker) return false;
  if (g.picker.kind === 'upgrade') {
    if (card.up) { say(g, 'Already upgraded.'); return false; }
    card.up = true;
    say(g, `Upgraded ${CARDS[card.id].name}+.`);
    g.sfx.push('power');
  } else if (g.picker.kind === 'remove') {
    if (g.shop && g.gold < g.shop.removePrice) { say(g, 'Not enough gold.'); return false; }
    if (g.shop) g.gold -= g.shop.removePrice;
    g.deck.splice(deckIdx, 1);
    say(g, `Burned ${CARDS[card.id].name} for lamp oil. Deck: ${g.deck.length}.`);
    g.sfx.push('coin');
    g.picker = null;
    g.screen = 'shop';
    return true;
  }
  g.picker = null;
  leaveToMap(g);
  return true;
}

const EVENTS = [
  { title: 'THE WRECKED MAIL BOAT', art: 'boat',
    text: 'A mail boat hangs on the rocks, sacks of letters swelling with seawater. Something glints in the cabin.',
    choices: [
      { label: 'Climb down for the glint', sub: 'Gain a relic, lose 8 HP', run(g) { g.hp -= 8; gainRelic(g, randomRelic(g)); } },
      { label: 'Haul the mail up', sub: 'Gain 70 gold', run(g) { gainGold(g, 70); say(g, 'The harbour pays well for dry letters.'); } },
      { label: 'Leave it to the tide', sub: 'Heal 10 HP', run(g) { g.hp = Math.min(g.maxHp, g.hp + 10); } },
    ] },
  { title: 'A GULL WITH A KEY', art: 'gull',
    text: 'The oldest gull on the rock watches you, a brass key in its beak. It clearly wants a trade.',
    choices: [
      { label: 'Trade a card for the key', sub: 'Remove a card, gain a relic', run(g) {
          if (g.deck.length > 6) g.deck.splice(g.rng.int(g.deck.length), 1);
          gainRelic(g, randomRelic(g)); } },
      { label: 'Feed it your lunch', sub: 'Heal 14 HP', run(g) { g.hp = Math.min(g.maxHp, g.hp + 14); } },
      { label: 'Shoo it off', sub: 'Gain 40 gold from the nest', run(g) { gainGold(g, 40); } },
    ] },
  { title: 'THE OLD KEEPER\u2019S CACHE', art: 'cache',
    text: 'Behind a loose stone: oil, charts, and a note in your own handwriting. You do not remember writing it.',
    choices: [
      { label: 'Study the charts', sub: 'Upgrade a random card', run(g) {
          const plain = g.deck.filter((c) => !c.up);
          if (plain.length) { const c = g.rng.pick(plain); c.up = true; say(g, `${CARDS[c.id].name}+. The note knew.`); } } },
      { label: 'Take the oil', sub: 'Gain 60 gold, heal 6', run(g) { gainGold(g, 60); g.hp = Math.min(g.maxHp, g.hp + 6); } },
      { label: 'Burn the note', sub: 'Max HP +6', run(g) { g.maxHp += 6; g.hp += 6; } },
    ] },
];
export function openEvent(g) {
  g.event = g.rng.pick(EVENTS);
  g.screen = 'event';
  g.sfx.push('event');
}
export function chooseEvent(g, i) {
  const choice = g.event?.choices[i];
  if (!choice) return;
  choice.run(g);
  g.sfx.push('card');
  if (g.hp <= 0) { endRun(g, false); return; }
  leaveToMap(g);
}

// ---- run end ----

export function scoreRun(g, won) {
  const s = g.stats;
  return Math.max(0, s.floors * 120 + s.kills * 45 + s.elites * 150 +
    g.gold + (won ? 600 + g.hp * 6 : 0) + g.deck.length * 4 - s.turns * 2);
}
export function gradeFor(score, won) {
  if (won && score >= 3200) return 'S';
  if (won && score >= 2600) return 'A';
  if (won) return 'B';
  if (score >= 1600) return 'C';
  if (score >= 800) return 'D';
  return 'E';
}
export function endRun(g, won) {
  const score = scoreRun(g, won);
  g.endInfo = { won, score, grade: gradeFor(score, won), floor: g.floor };
  g.screen = 'end';
  banner(g, won ? 'DAWN BREAKS' : 'THE LIGHT GOES OUT');
  g.sfx.push(won ? 'victory' : 'defeat');
}
export function tickFx(g, dt) {
  g.time += dt;
  if (g.msgT > 0) g.msgT -= dt;
  if (g.bannerT > 0) g.bannerT -= dt;
  g.shake = Math.max(0, g.shake - dt * 26);
  for (const f of g.floaters) f.t += dt;
  g.floaters = g.floaters.filter((f) => f.t < f.life);
  for (const p of g.particles) p.t += dt;
  g.particles = g.particles.filter((p) => p.t < p.life);
  if (g.combat) for (const e of g.combat.enemies) e.hitT = Math.max(0, e.hitT - dt);
}
