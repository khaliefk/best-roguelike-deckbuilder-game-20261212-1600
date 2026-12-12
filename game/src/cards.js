// The keeper's card pool: 32 original cards (attack / skill / power),
// three rarities, every card upgradeable. Effects are data; world.js
// resolves them. "beam" effects care about the lighthouse beam lane,
// the twist the whole deck is built around.

export const CARDS = {
  // ---- starter ----
  'lantern-jab': { name: 'Lantern Jab', cost: 1, type: 'attack', rarity: 'starter', art: 'lantern',
    desc: 'Deal 7 damage.', fx: { dmg: 7 }, upDesc: 'Deal 10 damage.', up: { dmg: 10 } },
  'shutter-guard': { name: 'Shutter Guard', cost: 1, type: 'skill', rarity: 'starter', art: 'shutter',
    desc: 'Gain 6 Block.', fx: { block: 6 }, upDesc: 'Gain 9 Block.', up: { block: 9 } },
  'slew-the-beam': { name: 'Slew the Beam', cost: 0, type: 'skill', rarity: 'starter', art: 'beam',
    desc: 'Rotate the BEAM to the next lane. Draw 1.', fx: { beam: 1, draw: 1 },
    upDesc: 'Rotate the BEAM. Draw 2.', up: { draw: 2 } },
  // ---- common ----
  'oil-flare': { name: 'Oil Flare', cost: 1, type: 'attack', rarity: 'common', art: 'flame',
    desc: 'Deal 8 damage. Apply 1 Vulnerable.', fx: { dmg: 8, vuln: 1 },
    upDesc: 'Deal 11 damage. Apply 2 Vulnerable.', up: { dmg: 11, vuln: 2 } },
  'glass-shard': { name: 'Glass Shard', cost: 0, type: 'attack', rarity: 'common', art: 'shard',
    desc: 'Deal 4 damage.', fx: { dmg: 4 }, upDesc: 'Deal 7 damage.', up: { dmg: 7 } },
  'harpoon-cast': { name: 'Harpoon Cast', cost: 2, type: 'attack', rarity: 'common', art: 'harpoon',
    desc: 'Deal 15 damage.', fx: { dmg: 15 }, upDesc: 'Deal 20 damage.', up: { dmg: 20 } },
  'salt-slash': { name: 'Salt Slash', cost: 1, type: 'attack', rarity: 'common', art: 'salt',
    desc: 'Deal 5 damage. Apply 3 Salt (poison).', fx: { dmg: 5, salt: 3 },
    upDesc: 'Deal 7 damage. Apply 5 Salt.', up: { dmg: 7, salt: 5 } },
  'wick-whip': { name: 'Wick Whip', cost: 1, type: 'attack', rarity: 'common', art: 'whip',
    desc: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 },
    upDesc: 'Deal 6 damage twice.', up: { dmg: 6 } },
  'sandbag-wall': { name: 'Sandbag Wall', cost: 1, type: 'skill', rarity: 'common', art: 'sandbag',
    desc: 'Gain 9 Block.', fx: { block: 9 }, upDesc: 'Gain 13 Block.', up: { block: 13 } },
  'rope-trick': { name: 'Rope Trick', cost: 1, type: 'skill', rarity: 'common', art: 'rope',
    desc: 'Apply 2 Weak. Gain 4 Block.', fx: { weak: 2, block: 4 },
    upDesc: 'Apply 3 Weak. Gain 7 Block.', up: { weak: 3, block: 7 } },
  'polish-lens': { name: 'Polish the Lens', cost: 1, type: 'skill', rarity: 'common', art: 'lens',
    desc: 'Draw 2 cards.', fx: { draw: 2 }, upDesc: 'Draw 3 cards.', up: { draw: 3 } },
  'steady-hands': { name: 'Steady Hands', cost: 0, type: 'skill', rarity: 'common', art: 'hand',
    desc: 'Gain 1 Energy. Exhaust.', fx: { energy: 1, exhaust: true },
    upDesc: 'Gain 2 Energy. Exhaust.', up: { energy: 2 } },
  'trim-the-wick': { name: 'Trim the Wick', cost: 1, type: 'skill', rarity: 'common', art: 'wick',
    desc: 'Gain 5 Block. Draw 1.', fx: { block: 5, draw: 1 },
    upDesc: 'Gain 8 Block. Draw 2.', up: { block: 8, draw: 2 } },
  // ---- uncommon ----
  'beam-lance': { name: 'Beam Lance', cost: 2, type: 'attack', rarity: 'uncommon', art: 'lance',
    desc: 'Deal 11 damage. In the BEAM it hits for TRIPLE instead of double.',
    fx: { dmg: 11, beamMult: 3 }, upDesc: 'Deal 14 damage. TRIPLE in the BEAM.', up: { dmg: 14 } },
  'storm-hook': { name: 'Storm Hook', cost: 1, type: 'attack', rarity: 'uncommon', art: 'hook',
    desc: 'Drag the enemy INTO the BEAM lane. Deal 7 damage.', fx: { dmg: 7, pullToBeam: true },
    upDesc: 'Drag into the BEAM. Deal 11 damage.', up: { dmg: 11 } },
  'signal-rocket': { name: 'Signal Rocket', cost: 1, type: 'attack', rarity: 'uncommon', art: 'rocket',
    desc: 'Deal 7 damage to ALL enemies.', fx: { dmg: 7, all: true },
    upDesc: 'Deal 10 damage to ALL enemies.', up: { dmg: 10 } },
  'anchor-drop': { name: 'Anchor Drop', cost: 2, type: 'attack', rarity: 'uncommon', art: 'anchor',
    desc: 'Deal 17 damage. Apply 2 Weak.', fx: { dmg: 17, weak: 2 },
    upDesc: 'Deal 22 damage. Apply 3 Weak.', up: { dmg: 22, weak: 3 } },
  'keel-splitter': { name: 'Keel Splitter', cost: 3, type: 'attack', rarity: 'uncommon', art: 'keel',
    desc: 'Deal 26 damage.', fx: { dmg: 26 }, upDesc: 'Deal 34 damage.', up: { dmg: 34 } },
  'prism-burst': { name: 'Prism Burst', cost: 2, type: 'attack', rarity: 'uncommon', art: 'prism',
    desc: 'Deal damage equal to your Block + 6.', fx: { dmgFromBlock: 6 },
    upDesc: 'Deal damage equal to your Block + 12.', up: { dmgFromBlock: 12 } },
  'foghorn': { name: 'Foghorn Blast', cost: 1, type: 'skill', rarity: 'uncommon', art: 'horn',
    desc: 'ALL enemies gain 2 Weak. Draw 1.', fx: { weak: 2, all: true, draw: 1 },
    upDesc: 'ALL enemies gain 3 Weak. Draw 1.', up: { weak: 3 } },
  'mirror-shutters': { name: 'Mirror Shutters', cost: 2, type: 'skill', rarity: 'uncommon', art: 'mirror',
    desc: 'Gain 14 Block.', fx: { block: 14 }, upDesc: 'Gain 19 Block.', up: { block: 19 } },
  'mend-the-nets': { name: 'Mend the Nets', cost: 1, type: 'skill', rarity: 'uncommon', art: 'net',
    desc: 'Heal 7 HP. Exhaust.', fx: { heal: 7, exhaust: true },
    upDesc: 'Heal 11 HP. Exhaust.', up: { heal: 11 } },
  'chart-the-reef': { name: 'Chart the Reef', cost: 0, type: 'skill', rarity: 'uncommon', art: 'chart',
    desc: 'Draw 2. Rotate the BEAM.', fx: { draw: 2, beam: 1, exhaust: true },
    upDesc: 'Draw 3. Rotate the BEAM.', up: { draw: 3 } },
  'oilskin-coat': { name: 'Oilskin Coat', cost: 1, type: 'skill', rarity: 'uncommon', art: 'coat',
    desc: 'Gain 7 Block. Gain 1 Strength.', fx: { block: 7, str: 1 },
    upDesc: 'Gain 10 Block. Gain 2 Strength.', up: { block: 10, str: 2 } },
  'keepers-oath': { name: "Keeper's Oath", cost: 1, type: 'power', rarity: 'uncommon', art: 'oath',
    desc: 'POWER: Gain 2 Strength.', fx: { str: 2 }, upDesc: 'POWER: Gain 3 Strength.', up: { str: 3 } },
  'brass-dynamo': { name: 'Brass Dynamo', cost: 1, type: 'power', rarity: 'uncommon', art: 'dynamo',
    desc: 'POWER: Attacks also grant 2 Block.', fx: { power: 'dynamo' },
    upDesc: 'POWER: Attacks also grant 3 Block.', up: { powerAmt: 3 } },
  // ---- rare ----
  'dawn-breaker': { name: 'Dawn Breaker', cost: 3, type: 'attack', rarity: 'rare', art: 'dawn',
    desc: 'Deal 16 damage to ALL. Apply 2 Vulnerable to ALL.',
    fx: { dmg: 16, all: true, vuln: 2 },
    upDesc: 'Deal 21 damage to ALL. Apply 3 Vulnerable.', up: { dmg: 21, vuln: 3 } },
  'final-flare': { name: 'Final Flare', cost: 2, type: 'attack', rarity: 'rare', art: 'flare',
    desc: 'Deal 30 damage. Exhaust.', fx: { dmg: 30, exhaust: true },
    upDesc: 'Deal 40 damage. Exhaust.', up: { dmg: 40 } },
  'second-wick': { name: 'Second Wick', cost: 2, type: 'power', rarity: 'rare', art: 'wick2',
    desc: 'POWER: Gain 1 extra Energy every turn.', fx: { power: 'energy' },
    upDesc: 'POWER: Extra Energy. Draw 1 now.', up: { draw: 1 } },
  'twin-lamps': { name: 'Twin Lamps', cost: 2, type: 'power', rarity: 'rare', art: 'twin',
    desc: 'POWER: The BEAM lights ALL three lanes.', fx: { power: 'twin' },
    upDesc: 'POWER: BEAM lights all lanes. Draw 1.', up: { draw: 1 } },
  'tide-chart': { name: 'Tide Chart', cost: 2, type: 'power', rarity: 'rare', art: 'tide',
    desc: 'POWER: Draw 1 extra card every turn.', fx: { power: 'draw' },
    upDesc: 'POWER: Extra draw. Gain 8 Block.', up: { block: 8 } },
  'stormglass-heart': { name: 'Stormglass Heart', cost: 1, type: 'power', rarity: 'rare', art: 'heart',
    desc: 'POWER: Gain 5 Block at the start of your turn.', fx: { power: 'block' },
    upDesc: 'POWER: Gain 8 Block each turn start.', up: { powerAmt: 8 } },
};

export const RELICS = {
  'stormglass': { name: 'Stormglass', art: 'glass', desc: 'Start each fight with 8 Block.' },
  'gull-feather': { name: 'Gull Feather', art: 'feather', desc: 'Draw 1 extra card on turn 1.' },
  'iron-wick': { name: 'Iron Wick', art: 'wick', desc: 'The BEAM deals +3 damage per hit.' },
  'drowned-compass': { name: 'Drowned Compass', art: 'compass', desc: 'Gain 25% more gold.' },
  'salt-heart': { name: 'Salt Heart', art: 'heart', desc: 'Heal 4 HP after every fight.' },
  'lens-polish': { name: 'Lens Polish', art: 'lens', desc: '+1 Energy on turn 1 of each fight.' },
  'keepers-key': { name: "Keeper's Key", art: 'key', desc: 'Max HP +12, heal 12.' },
  'brass-bell': { name: 'Brass Bell', art: 'bell', desc: 'Enemies start each fight with 1 Weak.' },
};

let uid = 1;
export function makeCard(id, upgraded = false) {
  return { uid: uid++, id, up: upgraded };
}
export function cardDef(card) { return CARDS[card.id]; }
export function cardFx(card) {
  const d = CARDS[card.id];
  return card.up ? { ...d.fx, ...(d.up || {}) } : d.fx;
}
export function cardName(card) {
  return CARDS[card.id].name + (card.up ? '+' : '');
}
export function cardDesc(card) {
  const d = CARDS[card.id];
  return card.up && d.upDesc ? d.upDesc : d.desc;
}
export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push(makeCard('lantern-jab'));
  for (let i = 0; i < 4; i++) deck.push(makeCard('shutter-guard'));
  deck.push(makeCard('slew-the-beam'));
  return deck;
}
export function rewardPool(rng, n = 3) {
  const ids = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 200) {
    const roll = rng();
    const rarity = roll < 0.55 ? 'common' : roll < 0.88 ? 'uncommon' : 'rare';
    const pool = ids.filter((id) => CARDS[id].rarity === rarity && !out.includes(id));
    if (pool.length) out.push(rng.pick(pool));
  }
  return out;
}
