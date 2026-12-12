// Storm creatures that climb the rock to put the light out.
// Each has a readable intent pattern: the keeper always sees the next
// move (attack / block / buff / debuff) before committing cards.

export const ENEMIES = {
  'rain-imp': { name: 'Rain Imp', hp: 30, art: 'imp', scale: 0.82, moves: [
    { kind: 'attack', dmg: 6 }, { kind: 'attack', dmg: 8 }, { kind: 'debuff', weak: 1 }] },
  'gale-hound': { name: 'Gale Hound', hp: 38, art: 'hound', scale: 0.9, moves: [
    { kind: 'attack', dmg: 7, hits: 2 }, { kind: 'attack', dmg: 11 }, { kind: 'buff', str: 2 }] },
  'fog-wraith': { name: 'Fog Wraith', hp: 34, art: 'wraith', scale: 0.95, moves: [
    { kind: 'debuff', vuln: 2 }, { kind: 'attack', dmg: 10 }, { kind: 'block', block: 10 }] },
  'hail-brute': { name: 'Hail Brute', hp: 52, art: 'brute', scale: 1.08, moves: [
    { kind: 'attack', dmg: 13 }, { kind: 'block', block: 14 }, { kind: 'attack', dmg: 9, hits: 2 }] },
  'thunder-eel': { name: 'Thunder Eel', hp: 40, art: 'eel', scale: 0.95, moves: [
    { kind: 'attack', dmg: 5, hits: 3 }, { kind: 'buff', str: 2 }, { kind: 'attack', dmg: 13 }] },
  'drowned-bell': { name: 'Drowned Bell', hp: 46, art: 'bell', scale: 1.0, moves: [
    { kind: 'block', block: 12 }, { kind: 'attack', dmg: 12 }, { kind: 'debuff', weak: 2 }] },
  'wreck-gull': { name: 'Wreck Gull', hp: 28, art: 'gull', scale: 0.8, moves: [
    { kind: 'attack', dmg: 5, hits: 2 }, { kind: 'attack', dmg: 9 }] },
  'squall-captain': { name: 'Captain Squall', hp: 92, art: 'captain', scale: 1.18, elite: true, moves: [
    { kind: 'attack', dmg: 13 }, { kind: 'buff', str: 3 }, { kind: 'attack', dmg: 8, hits: 2 },
    { kind: 'block', block: 16 }] },
  'widow-of-wrecks': { name: 'Widow of Wrecks', hp: 86, art: 'widow', scale: 1.15, elite: true, moves: [
    { kind: 'debuff', vuln: 2 }, { kind: 'attack', dmg: 16 }, { kind: 'attack', dmg: 7, hits: 3 },
    { kind: 'block', block: 12 }] },
  'mother-of-storms': { name: 'MOTHER OF STORMS', hp: 185, art: 'mother', scale: 1.45, boss: true, moves: [
    { kind: 'attack', dmg: 15 }, { kind: 'attack', dmg: 8, hits: 2 }, { kind: 'buff', str: 3 },
    { kind: 'debuff', weak: 2 }, { kind: 'attack', dmg: 20 }, { kind: 'block', block: 20 }] },
};

export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['mother-of-storms'];
  if (kind === 'elite') return [rng.pick(['squall-captain', 'widow-of-wrecks'])];
  const early = [['rain-imp'], ['wreck-gull', 'rain-imp'], ['gale-hound'], ['fog-wraith']];
  const mid = [['gale-hound', 'rain-imp'], ['hail-brute'], ['thunder-eel', 'wreck-gull'],
    ['fog-wraith', 'gale-hound'], ['drowned-bell']];
  const late = [['hail-brute', 'rain-imp'], ['thunder-eel', 'fog-wraith'],
    ['drowned-bell', 'gale-hound'], ['hail-brute', 'thunder-eel'],
    ['fog-wraith', 'wreck-gull', 'rain-imp']];
  const pool = floor <= 3 ? early : floor <= 8 ? mid : late;
  return [...rng.pick(pool)];
}

export function intentLabel(move) {
  if (!move) return '';
  if (move.kind === 'attack') return move.hits > 1 ? `${move.dmg}x${move.hits}` : `${move.dmg}`;
  if (move.kind === 'block') return `${move.block} BLOCK`;
  if (move.kind === 'buff') return `STR +${move.str}`;
  if (move.kind === 'debuff') return move.weak ? `WEAK ${move.weak}` : `VULN ${move.vuln}`;
  return move.kind.toUpperCase();
}
