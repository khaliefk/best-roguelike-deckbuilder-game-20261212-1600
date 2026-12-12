// The climb: a seeded branching chart of 13 floors up the rock.
// Floor 1 is a battle, the top is the boss, rest/shop/event/elite are
// scattered with guarantees, and every node keeps a path to the top.

export const FLOORS = 13;
export const NODE_TYPES = {
  battle: { label: 'BATTLE', icon: 'swords' },
  elite: { label: 'ELITE', icon: 'skull' },
  rest: { label: 'REST', icon: 'flame' },
  shop: { label: 'SHOP', icon: 'coin' },
  event: { label: 'EVENT', icon: 'question' },
  boss: { label: 'BOSS', icon: 'storm' },
};

export function generateMap(rng) {
  const floors = [];
  for (let f = 0; f < FLOORS; f++) {
    const count = f === FLOORS - 1 ? 1 : f === 0 ? 3 : rng.range(2, 4);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      nodes.push({
        id: `${f}-${i}`, floor: f, col: count === 1 ? 0.5 : i / (count - 1),
        type: 'battle', next: [], visited: false,
      });
    }
    floors.push(nodes);
  }
  // Connect each node to 1-2 nearest nodes on the floor above, then make
  // sure every upper node has at least one incoming edge (no orphans).
  for (let f = 0; f < FLOORS - 1; f++) {
    const below = floors[f], above = floors[f + 1];
    for (const node of below) {
      const sorted = [...above].sort((a, b) =>
        Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    for (const up of above) {
      const hasIn = below.some((n) => n.next.includes(up.id));
      if (!hasIn) {
        const nearest = [...below].sort((a, b) =>
          Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        if (!nearest.next.includes(up.id)) nearest.next.push(up.id);
      }
    }
  }
  // Room types with pacing rules.
  for (let f = 1; f < FLOORS - 1; f++) {
    for (const node of floors[f]) {
      const roll = rng();
      if (f >= 4 && roll < 0.14) node.type = 'elite';
      else if (roll < 0.30) node.type = 'event';
      else if (roll < 0.42) node.type = 'rest';
      else if (roll < 0.52) node.type = 'shop';
      else node.type = 'battle';
    }
  }
  floors[FLOORS - 2].forEach((n) => { n.type = 'rest'; }); // breathe before the boss
  floors[FLOORS - 1][0].type = 'boss';
  // Guarantee at least one shop and two elites somewhere mid-climb.
  const flat = floors.flat();
  if (!flat.some((n) => n.type === 'shop')) rng.pick(floors[6]).type = 'shop';
  let elites = flat.filter((n) => n.type === 'elite').length;
  for (const f of [5, 8, 10]) {
    if (elites >= 2) break;
    const node = rng.pick(floors[f].filter((n) => n.type !== 'shop'));
    if (node && node.type !== 'elite') { node.type = 'elite'; elites++; }
  }
  return floors;
}

export function nodeById(floors, id) {
  for (const row of floors) for (const n of row) if (n.id === id) return n;
  return null;
}

export function hasPathToBoss(floors) {
  const bossId = floors[FLOORS - 1][0].id;
  const seen = new Set();
  const stack = floors[0].map((n) => n.id);
  while (stack.length) {
    const id = stack.pop();
    if (id === bossId) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    const node = nodeById(floors, id);
    if (node) stack.push(...node.next);
  }
  return false;
}
