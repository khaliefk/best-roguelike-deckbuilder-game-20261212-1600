// Canvas rendering for KEEP THE LAST BEAM. Everything is procedural
// vector art; render() also rebuilds the hitbox list input.js clicks on.

import { CARDS, RELICS, cardName, cardDesc } from './cards.js';
import { intentLabel } from './enemies.js';
import { NODE_TYPES, FLOORS } from './mapgen.js';
import { availableNodes, beamLights } from './world.js';

export const hits = [];
export const LANE_X = [620, 862, 1104];
export const GROUND_Y = 456;

const INK = '#f4ecd8', DIM = '#b9c6d4', GOLD = '#ffd35c', RED = '#ff7a6b',
  GREEN = '#8ce68c', BLUE = '#9fd8ff', PURPLE = '#c3a6ff';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function txt(ctx, s, x, y, size = 18, color = INK, align = 'center', font = 'Arial') {
  ctx.font = `bold ${size}px ${font}, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color, lineH = size + 4, align = 'center') {
  ctx.font = `bold ${size}px Arial, sans-serif`;
  const words = s.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) { lines.push(line); line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => txt(ctx, l, x, y + i * lineH, size, color, align));
  return lines.length;
}
function button(ctx, x, y, w, h, label, action, data = null, opts = {}) {
  const hover = opts.view && opts.view.mx >= x && opts.view.mx <= x + w &&
    opts.view.my >= y && opts.view.my <= y + h;
  ctx.fillStyle = opts.disabled ? '#33404f' : hover ? '#8a5a1d' : (opts.color || '#5d3f14');
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = opts.disabled ? '#55606c' : GOLD; ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  txt(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 22,
    opts.disabled ? '#8b96a2' : '#fff3d6');
  if (!opts.disabled) hits.push({ x, y, w, h, action, data });
  return hover;
}

// ---------- background scenery ----------
function sky(ctx, g, dawn = false) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  if (dawn) { grad.addColorStop(0, '#2c4a6e'); grad.addColorStop(0.55, '#c97b4a'); grad.addColorStop(1, '#f2c078'); }
  else { grad.addColorStop(0, '#071426'); grad.addColorStop(0.55, '#0e2a47'); grad.addColorStop(1, '#17405e'); }
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 720);
  // stars / rain
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173 + 41) % 1280, y = (i * 97 + 13) % 300;
    ctx.globalAlpha = 0.25 + ((i * 7) % 10) / 16;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // moon
  ctx.fillStyle = dawn ? '#ffe9b8' : '#e9eef2';
  ctx.beginPath(); ctx.arc(1150, 96, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dawn ? '#c97b4a' : '#0e2a47';
  ctx.beginPath(); ctx.arc(1166, 86, 30, 0, Math.PI * 2); ctx.fill();
  // storm clouds
  ctx.fillStyle = dawn ? 'rgba(96,64,72,0.85)' : 'rgba(16,32,52,0.92)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 260 + (g.time * 7) % 260) % 1500) - 120;
    const cy = 46 + (i % 3) * 30;
    for (const [dx, dy, r] of [[0, 0, 52], [46, 8, 40], [-48, 10, 38], [8, -18, 42]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // sea
  const sea = ctx.createLinearGradient(0, 470, 0, 720);
  sea.addColorStop(0, '#123a56'); sea.addColorStop(1, '#081c2e');
  ctx.fillStyle = sea; ctx.fillRect(0, 470, 1280, 250);
  ctx.strokeStyle = 'rgba(159,216,255,0.35)'; ctx.lineWidth = 2.5;
  for (let row = 0; row < 5; row++) {
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 32) {
      const y = 492 + row * 34 + Math.sin(x / 70 + g.time * 1.6 + row) * 5;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // the rock
  ctx.fillStyle = '#22303e';
  ctx.beginPath();
  ctx.moveTo(0, 720); ctx.lineTo(0, 482); ctx.lineTo(240, 454); ctx.lineTo(560, 468);
  ctx.lineTo(900, 456); ctx.lineTo(1280, 478); ctx.lineTo(1280, 720);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c3f50';
  ctx.beginPath();
  ctx.moveTo(0, 482); ctx.lineTo(240, 454); ctx.lineTo(560, 468); ctx.lineTo(900, 456);
  ctx.lineTo(1280, 478); ctx.lineTo(1280, 498); ctx.lineTo(0, 506); ctx.closePath(); ctx.fill();
}

function lighthouse(ctx, g, lampX = 132, lampY = 168) {
  // tower
  const baseY = 486;
  ctx.fillStyle = '#e8e3d5';
  ctx.beginPath();
  ctx.moveTo(lampX - 44, baseY); ctx.lineTo(lampX - 26, lampY + 26);
  ctx.lineTo(lampX + 26, lampY + 26); ctx.lineTo(lampX + 44, baseY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8433a';
  for (let i = 0; i < 3; i++) {
    const y = lampY + 78 + i * 78, w = 30 + i * 5;
    ctx.beginPath();
    ctx.moveTo(lampX - w, y); ctx.lineTo(lampX + w, y);
    ctx.lineTo(lampX + w + 4, y + 38); ctx.lineTo(lampX - w - 4, y + 38);
    ctx.closePath(); ctx.fill();
  }
  // gallery + lamp room
  ctx.fillStyle = '#22303e'; ctx.fillRect(lampX - 38, lampY + 14, 76, 12);
  const glow = ctx.createRadialGradient(lampX, lampY, 4, lampX, lampY, 90);
  glow.addColorStop(0, 'rgba(255,230,150,0.95)');
  glow.addColorStop(0.35, 'rgba(255,211,92,0.45)');
  glow.addColorStop(1, 'rgba(255,211,92,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(lampX, lampY, 90, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(lampX - 17, lampY - 17, 34, 32);
  ctx.strokeStyle = '#22303e'; ctx.lineWidth = 4; ctx.strokeRect(lampX - 17, lampY - 17, 34, 32);
  ctx.beginPath(); ctx.moveTo(lampX, lampY - 17); ctx.lineTo(lampX, lampY + 15); ctx.stroke();
  ctx.fillStyle = '#22303e';
  ctx.beginPath(); ctx.moveTo(lampX - 28, lampY - 17); ctx.lineTo(lampX, lampY - 46);
  ctx.lineTo(lampX + 28, lampY - 17); ctx.closePath(); ctx.fill();
  // door + window
  ctx.fillStyle = '#22303e';
  rr(ctx, lampX - 13, baseY - 52, 26, 52, 12); ctx.fill();
  ctx.fillStyle = GOLD; ctx.fillRect(lampX - 6, lampY + 150, 12, 16);
}

function keeper(ctx, x, y, t, hurt = false) {
  const bob = Math.sin(t * 2.2) * 2.5;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 4 - bob, 44, 10, 0, 0, Math.PI * 2); ctx.fill();
  // oilskin coat
  ctx.fillStyle = hurt ? '#c9553e' : '#d9a13b';
  ctx.beginPath();
  ctx.moveTo(-26, 0); ctx.lineTo(-18, -86); ctx.lineTo(18, -86); ctx.lineTo(28, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b9822e'; ctx.fillRect(-19, -52, 38, 9);
  // scarf + head + sou'wester hat
  ctx.fillStyle = '#b8433a'; ctx.fillRect(-15, -96, 30, 13);
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(0, -108, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c20';
  ctx.beginPath(); ctx.arc(0, -100, 13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.fill(); // beard
  ctx.fillStyle = '#d9a13b';
  ctx.beginPath(); ctx.ellipse(0, -122, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -122, 17, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#22303e';
  ctx.beginPath(); ctx.arc(6, -110, 2.6, 0, Math.PI * 2); ctx.fill();
  // lantern arm
  ctx.strokeStyle = '#b9822e'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(16, -78); ctx.lineTo(44, -58); ctx.stroke();
  const flicker = 0.85 + Math.sin(t * 11) * 0.15;
  const glow = ctx.createRadialGradient(52, -42, 2, 52, -42, 52 * flicker);
  glow.addColorStop(0, 'rgba(255,230,150,0.9)'); glow.addColorStop(1, 'rgba(255,211,92,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(52, -42, 52 * flicker, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#22303e'; ctx.lineWidth = 3.5;
  ctx.strokeRect(42, -58, 20, 30);
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(45, -54, 14, 22);
  ctx.restore();
}

// ---------- creature art ----------
function eyes(ctx, x, y, gap, r = 4, color = '#ffd35c') {
  ctx.fillStyle = color;
  for (const dx of [-gap, gap]) { ctx.beginPath(); ctx.arc(x + dx, y, r, 0, Math.PI * 2); ctx.fill(); }
}
export function drawCreature(ctx, art, x, y, s, t, hit = false) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2 + x) * 4);
  ctx.scale(s, s);
  if (hit) ctx.translate(7, 0);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 6, 58, 12, 0, 0, Math.PI * 2); ctx.fill();
  const body = hit ? '#e8e3d5' : null;
  if (art === 'imp') {
    ctx.fillStyle = body || '#4a7fb5';
    ctx.beginPath(); ctx.ellipse(0, -52, 38, 46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body || '#d9e6f2';
    ctx.beginPath(); ctx.ellipse(0, -38, 22, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = body || '#33587d'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-34, -70); ctx.lineTo(-58, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, -70); ctx.lineTo(58, -44); ctx.stroke();
    ctx.fillStyle = '#ffd35c';
    for (const dx of [-22, 22]) {
      ctx.beginPath(); ctx.moveTo(dx - 8, -92); ctx.lineTo(dx + Math.sign(dx) * 14, -122);
      ctx.lineTo(dx + 10, -90); ctx.closePath(); ctx.fill();
    }
    eyes(ctx, 0, -72, 13, 5, '#ff7a6b');
    ctx.strokeStyle = '#22303e'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, -52, 12, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#fff';
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(dx - 3, -46); ctx.lineTo(dx + 3, -46); ctx.lineTo(dx, -38); ctx.closePath(); ctx.fill(); }
  } else if (art === 'hound') {
    ctx.fillStyle = body || '#5d6b7a';
    ctx.beginPath(); ctx.ellipse(0, -56, 62, 36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-58, -84, 30, 24, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-84, -78); ctx.lineTo(-112, -62); ctx.lineTo(-80, -56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = body || '#46525f';
    for (const dx of [-40, -14, 22, 46]) ctx.fillRect(dx, -34, 13, 34);
    ctx.strokeStyle = body || '#46525f'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(58, -72); ctx.quadraticCurveTo(92, -96, 88, -124); ctx.stroke();
    ctx.fillStyle = '#9fd8ff';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(-30 + i * 18, -88); ctx.lineTo(-22 + i * 18, -112);
      ctx.lineTo(-12 + i * 18, -86); ctx.closePath(); ctx.fill();
    }
    eyes(ctx, -62, -90, 9, 4, '#ffd35c');
    ctx.fillStyle = '#fff';
    for (const dx of [-100, -90]) { ctx.beginPath(); ctx.moveTo(dx, -64); ctx.lineTo(dx + 6, -64); ctx.lineTo(dx + 3, -54); ctx.closePath(); ctx.fill(); }
  } else if (art === 'wraith') {
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = body || '#a8c8dc';
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    for (let i = 0; i <= 4; i++) ctx.quadraticCurveTo(-42 + i * 21 + 10, -18, -42 + (i + 1) * 21, 0);
    ctx.lineTo(42, -86); ctx.quadraticCurveTo(0, -138, -42, -86);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#12283e';
    ctx.beginPath(); ctx.ellipse(0, -92, 24, 30, 0, 0, Math.PI * 2); ctx.fill();
    eyes(ctx, 0, -98, 10, 4.5, '#9fd8ff');
    ctx.beginPath(); ctx.ellipse(0, -74, 7, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = body || '#a8c8dc'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-38, -70); ctx.quadraticCurveTo(-72, -52, -64, -26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(38, -70); ctx.quadraticCurveTo(72, -84, 78, -112); ctx.stroke();
  } else if (art === 'brute') {
    ctx.fillStyle = body || '#7d8fa3';
    ctx.beginPath(); ctx.ellipse(0, -64, 58, 62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body || '#67798c';
    ctx.beginPath(); ctx.ellipse(-58, -58, 24, 42, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(58, -58, 24, 42, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9e6f2';
    for (let i = 0; i < 6; i++) {
      const dx = -44 + i * 18;
      ctx.beginPath(); ctx.moveTo(dx, -112); ctx.lineTo(dx + 9, -142 - (i % 2) * 14);
      ctx.lineTo(dx + 18, -110); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = body || '#93a7ba';
    ctx.beginPath(); ctx.ellipse(0, -44, 34, 30, 0, 0, Math.PI * 2); ctx.fill();
    eyes(ctx, 0, -86, 15, 5, '#ff7a6b');
    ctx.strokeStyle = '#22303e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-24, -98); ctx.lineTo(-6, -90); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, -98); ctx.lineTo(6, -90); ctx.stroke();
    ctx.fillStyle = '#fff';
    for (const dx of [-14, 14]) { ctx.beginPath(); ctx.moveTo(dx - 5, -34); ctx.lineTo(dx + 5, -34); ctx.lineTo(dx, -50); ctx.closePath(); ctx.fill(); }
  } else if (art === 'eel') {
    ctx.strokeStyle = body || '#3e8f7a'; ctx.lineWidth = 30; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-64, 0);
    ctx.quadraticCurveTo(-30, -66, 6, -40);
    ctx.quadraticCurveTo(38, -18, 30, -78);
    ctx.stroke();
    ctx.fillStyle = body || '#4da68c';
    ctx.beginPath(); ctx.ellipse(30, -92, 27, 21, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd35c';
    ctx.beginPath(); ctx.moveTo(8, -108); ctx.lineTo(28, -136); ctx.lineTo(38, -106); ctx.closePath(); ctx.fill();
    eyes(ctx, 24, -96, 9, 4, '#ffd35c');
    ctx.strokeStyle = '#ffd35c'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(52, -82); ctx.lineTo(66, -70); ctx.lineTo(56, -68); ctx.lineTo(72, -54); ctx.stroke();
    ctx.fillStyle = '#fff';
    for (const dx of [40, 50]) { ctx.beginPath(); ctx.moveTo(dx, -80); ctx.lineTo(dx + 6, -80); ctx.lineTo(dx + 3, -70); ctx.closePath(); ctx.fill(); }
  } else if (art === 'bell') {
    ctx.fillStyle = body || '#8a6d3b';
    ctx.beginPath();
    ctx.moveTo(-46, -6); ctx.quadraticCurveTo(-44, -84, -18, -104);
    ctx.lineTo(18, -104); ctx.quadraticCurveTo(44, -84, 46, -6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = body || '#a8843f'; ctx.fillRect(-52, -16, 104, 14);
    ctx.strokeStyle = body || '#6d5626'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, -112, 15, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#3e8f7a';
    for (const [dx, dy] of [[-30, -30], [26, -52], [-8, -78], [34, -22]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 9, 0, Math.PI * 2); ctx.fill();
    }
    eyes(ctx, 0, -66, 14, 5, '#ffd35c');
    ctx.fillStyle = '#22303e';
    ctx.beginPath(); ctx.ellipse(0, -38, 15, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = body || '#6d5626'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 2); ctx.stroke();
    ctx.fillStyle = body || '#a8843f';
    ctx.beginPath(); ctx.arc(0, 4, 11, 0, Math.PI * 2); ctx.fill();
  } else if (art === 'gull') {
    ctx.fillStyle = body || '#e8eef2';
    ctx.beginPath(); ctx.ellipse(0, -52, 44, 30, -0.15, 0, Math.PI * 2); ctx.fill();
    const flap = Math.sin(t * 6 + x) * 16;
    ctx.fillStyle = body || '#c3d2de';
    ctx.beginPath(); ctx.moveTo(-8, -70); ctx.quadraticCurveTo(-66, -104 - flap, -88, -58 - flap);
    ctx.quadraticCurveTo(-40, -52, -6, -48); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, -72); ctx.quadraticCurveTo(64, -110 - flap, 92, -84 - flap);
    ctx.quadraticCurveTo(48, -56, 14, -50); ctx.closePath(); ctx.fill();
    ctx.fillStyle = body || '#e8eef2';
    ctx.beginPath(); ctx.arc(-42, -80, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e08a2e';
    ctx.beginPath(); ctx.moveTo(-58, -84); ctx.lineTo(-88, -74); ctx.lineTo(-57, -70); ctx.closePath(); ctx.fill();
    eyes(ctx, -46, -84, 7, 3.5, '#22303e');
    ctx.strokeStyle = '#e08a2e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-8, -26); ctx.lineTo(-10, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -26); ctx.lineTo(14, -4); ctx.stroke();
  } else if (art === 'captain' || art === 'widow') {
    const coat = art === 'captain' ? '#274b63' : '#3a2c4a';
    ctx.fillStyle = body || coat;
    ctx.beginPath();
    ctx.moveTo(-44, 0); ctx.lineTo(-26, -96); ctx.lineTo(26, -96); ctx.lineTo(46, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = GOLD; ctx.fillRect(-26, -58, 52, 8);
    ctx.fillStyle = '#e8eef2';
    for (const dy of [-84, -70]) { ctx.beginPath(); ctx.arc(0, dy, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = art === 'captain' ? '#c9d6c2' : '#d8cfe0';
    ctx.beginPath(); ctx.arc(0, -112, 19, 0, Math.PI * 2); ctx.fill();
    if (art === 'captain') {
      ctx.fillStyle = '#1c3648';
      ctx.beginPath(); ctx.ellipse(0, -126, 36, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-20, -152, 40, 28);
      ctx.fillStyle = GOLD; ctx.fillRect(-20, -132, 40, 6);
      ctx.fillStyle = '#5d6b7a';
      ctx.beginPath(); ctx.arc(0, -98, 15, 0.1 * Math.PI, 0.9 * Math.PI); ctx.fill();
      ctx.strokeStyle = '#c9d6c2'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(30, -80); ctx.lineTo(66, -118); ctx.stroke();
      ctx.fillStyle = '#d9e6f2';
      ctx.beginPath(); ctx.moveTo(66, -118); ctx.lineTo(84, -146); ctx.lineTo(72, -112); ctx.closePath(); ctx.fill();
    } else {
      ctx.globalAlpha = 0.75; ctx.fillStyle = '#241a33';
      ctx.beginPath(); ctx.moveTo(-30, -136); ctx.quadraticCurveTo(0, -160, 30, -136);
      ctx.lineTo(40, -60); ctx.quadraticCurveTo(0, -84, -40, -60); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#d8cfe0'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-26, -84); ctx.quadraticCurveTo(-58, -60, -52, -30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(26, -84); ctx.quadraticCurveTo(58, -60, 52, -30); ctx.stroke();
    }
    eyes(ctx, 0, -114, 8, 4, art === 'captain' ? '#ffd35c' : '#ff9de2');
  } else { // mother of storms
    ctx.fillStyle = body || '#1d3550';
    ctx.beginPath(); ctx.ellipse(0, -96, 76, 84, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body || '#274b63';
    for (const [dx, dy, r] of [[-58, -70, 40], [58, -70, 40], [-34, -150, 42], [36, -150, 42], [0, -168, 46]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = body || '#274b63'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 62, -50);
      ctx.quadraticCurveTo(side * 104, -18 + Math.sin(t * 3) * 8, side * 88, 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd35c';
    ctx.beginPath(); ctx.moveTo(-6, -196); ctx.lineTo(16, -238); ctx.lineTo(8, -206);
    ctx.lineTo(30, -206); ctx.lineTo(-2, -168); ctx.lineTo(2, -196); ctx.closePath(); ctx.fill();
    eyes(ctx, 0, -112, 26, 7, '#ffd35c');
    ctx.fillStyle = '#071426';
    ctx.beginPath(); ctx.ellipse(0, -66, 30, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) {
      const dx = -25 + i * 10;
      ctx.beginPath(); ctx.moveTo(dx, -80); ctx.lineTo(dx + 7, -80); ctx.lineTo(dx + 3.5, -64); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

// ---------- card art glyphs ----------
function glyph(ctx, art, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const gold = GOLD, ink = '#22303e';
  if (art === 'flame' || art === 'flare' || art === 'wick' || art === 'wick2') {
    ctx.fillStyle = '#e25822';
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.quadraticCurveTo(22, -4, 14, 16);
    ctx.quadraticCurveTo(8, 30, 0, 30); ctx.quadraticCurveTo(-16, 28, -15, 8);
    ctx.quadraticCurveTo(-14, -8, 0, -30); ctx.fill();
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(11, 6, 6, 18);
    ctx.quadraticCurveTo(0, 26, -6, 18); ctx.quadraticCurveTo(-10, 4, 0, -8); ctx.fill();
  } else if (art === 'lantern' || art === 'twin') {
    for (const dx of art === 'twin' ? [-16, 16] : [0]) {
      const glow = ctx.createRadialGradient(dx, 0, 2, dx, 0, 34);
      glow.addColorStop(0, 'rgba(255,230,150,0.95)'); glow.addColorStop(1, 'rgba(255,211,92,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(dx, 0, 34, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.strokeRect(dx - 12, -20, 24, 38);
      ctx.fillStyle = '#ffe9a8'; ctx.fillRect(dx - 8, -15, 16, 28);
      ctx.beginPath(); ctx.arc(dx, -24, 8, Math.PI, 0); ctx.stroke();
    }
  } else if (art === 'beam' || art === 'lance' || art === 'dawn') {
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.moveTo(-30, -8); ctx.lineTo(34, -26); ctx.lineTo(34, 26); ctx.lineTo(-30, 8);
    ctx.closePath(); ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(-28, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 3.5; ctx.strokeRect(-38, -14, 18, 28);
  } else if (art === 'shutter' || art === 'mirror' || art === 'coat' || art === 'sandbag') {
    ctx.fillStyle = art === 'mirror' ? BLUE : '#7d8fa3';
    ctx.beginPath();
    ctx.moveTo(0, -30); ctx.lineTo(26, -20); ctx.lineTo(26, 6);
    ctx.quadraticCurveTo(26, 26, 0, 34); ctx.quadraticCurveTo(-26, 26, -26, 6);
    ctx.lineTo(-26, -20); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, 24); ctx.stroke();
  } else if (art === 'harpoon' || art === 'hook' || art === 'keel' || art === 'shard' || art === 'salt' || art === 'whip') {
    ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-26, 28); ctx.lineTo(14, -12); ctx.stroke();
    ctx.fillStyle = '#d9e6f2';
    ctx.beginPath(); ctx.moveTo(8, -26); ctx.lineTo(32, -32); ctx.lineTo(22, -6); ctx.lineTo(12, -12);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.stroke();
  } else if (art === 'anchor') {
    ctx.strokeStyle = '#d9e6f2'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 24); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -24, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 2, 28, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#d9e6f2';
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 28, 10); ctx.lineTo(side * 38, -6); ctx.lineTo(side * 18, -2);
      ctx.closePath(); ctx.fill();
    }
  } else if (art === 'rocket') {
    ctx.fillStyle = RED;
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.quadraticCurveTo(16, -8, 12, 16);
    ctx.lineTo(-12, 16); ctx.quadraticCurveTo(-16, -8, 0, -34); ctx.fill();
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.moveTo(-12, 16); ctx.lineTo(0, 36); ctx.lineTo(12, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -8, 6, 0, Math.PI * 2); ctx.fill();
  } else if (art === 'lens' || art === 'prism' || art === 'glass') {
    ctx.fillStyle = BLUE; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(28, 24); ctx.lineTo(-28, 24); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = ink; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.strokeStyle = gold; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(36, -14); ctx.stroke();
    ctx.strokeStyle = RED; ctx.beginPath(); ctx.moveTo(4, 10); ctx.lineTo(36, 12); ctx.stroke();
  } else if (art === 'heart') {
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.moveTo(0, 28); ctx.quadraticCurveTo(-36, 2, -26, -16);
    ctx.quadraticCurveTo(-16, -32, 0, -16); ctx.quadraticCurveTo(16, -32, 26, -16);
    ctx.quadraticCurveTo(36, 2, 0, 28); ctx.fill();
  } else if (art === 'horn' || art === 'bell') {
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.moveTo(-26, -6); ctx.lineTo(14, -22); ctx.lineTo(14, 22); ctx.lineTo(-26, 8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = BLUE; ctx.lineWidth = 4.5;
    for (const r of [14, 24]) { ctx.beginPath(); ctx.arc(18, 0, r, -0.8, 0.8); ctx.stroke(); }
  } else if (art === 'rope' || art === 'net' || art === 'chart' || art === 'tide') {
    ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 5;
    for (const r of [26, 17, 8]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = BLUE; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-30, 28); ctx.quadraticCurveTo(-10, 18, 8, 28);
    ctx.quadraticCurveTo(20, 34, 32, 26); ctx.stroke();
  } else if (art === 'dynamo' || art === 'oath' || art === 'key' || art === 'compass') {
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = gold; ctx.lineWidth = 8;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 22, Math.sin(a) * 22);
      ctx.lineTo(Math.cos(a) * 33, Math.sin(a) * 33); ctx.stroke();
    }
  } else if (art === 'feather') {
    ctx.fillStyle = '#e8eef2';
    ctx.beginPath(); ctx.moveTo(-18, 30); ctx.quadraticCurveTo(-24, -18, 24, -32);
    ctx.quadraticCurveTo(26, 10, -8, 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7d8fa3'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-18, 30); ctx.quadraticCurveTo(0, 0, 22, -30); ctx.stroke();
  } else { // hand and fallback: a bright star
    ctx.fillStyle = gold;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 14 : 32;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

const RARITY_FRAME = { starter: '#7d8fa3', common: '#c9b489', uncommon: '#3e8f7a', rare: GOLD };
const TYPE_COLOR = { attack: '#a63a2e', skill: '#2e5d8a', power: '#5d3a8a' };

export function drawCard(ctx, card, cx, cy, w, opts = {}) {
  const def = CARDS[card.id];
  const h = w * 1.4;
  ctx.save();
  ctx.translate(cx, cy);
  if (opts.rot) ctx.rotate(opts.rot);
  if (opts.dim) ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, -w / 2 + 4, -h / 2 + 7, w, h, 14); ctx.fill();
  ctx.fillStyle = '#1d2f42';
  rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill();
  ctx.strokeStyle = opts.selected ? '#fff3d6' : RARITY_FRAME[def.rarity];
  ctx.lineWidth = opts.selected ? 6 : 4.5;
  rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.stroke();
  // name banner
  ctx.fillStyle = TYPE_COLOR[def.type];
  rr(ctx, -w / 2 + 7, -h / 2 + 7, w - 14, h * 0.17, 8); ctx.fill();
  const nameSize = w * (cardName(card).length > 15 ? 0.105 : 0.125);
  txt(ctx, cardName(card), 6, -h / 2 + 7 + h * 0.085, nameSize, '#fff3d6');
  // art window
  const artY = -h / 2 + h * 0.20, artH = h * 0.34;
  const grad = ctx.createLinearGradient(0, artY, 0, artY + artH);
  grad.addColorStop(0, '#0e2a47'); grad.addColorStop(1, '#274b63');
  ctx.fillStyle = grad;
  rr(ctx, -w / 2 + 9, artY, w - 18, artH, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(244,236,216,0.4)'; ctx.lineWidth = 2;
  rr(ctx, -w / 2 + 9, artY, w - 18, artH, 8); ctx.stroke();
  glyph(ctx, def.art, 0, artY + artH / 2, w / 150);
  // desc
  const descSize = Math.max(12.5, w * 0.092);
  wrap(ctx, cardDesc(card), 0, artY + artH + h * 0.075, w - 22, descSize, INK, descSize + 4.5);
  // type + rarity footer
  txt(ctx, `${def.type.toUpperCase()} · ${def.rarity.toUpperCase()}`,
    0, h / 2 - h * 0.055, w * 0.088, DIM);
  // cost orb
  ctx.fillStyle = opts.affordable === false ? '#55606c' : '#e25822';
  ctx.beginPath(); ctx.arc(-w / 2 + 4, -h / 2 + 4, w * 0.145, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-w / 2 + 4, -h / 2 + 4, w * 0.145, 0, Math.PI * 2); ctx.stroke();
  txt(ctx, String(def.cost), -w / 2 + 4, -h / 2 + 5, w * 0.19, '#ffffff');
  ctx.restore();
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

// ---------- HUD ----------
function hud(ctx, g, view) {
  ctx.fillStyle = 'rgba(5,13,24,0.88)';
  ctx.fillRect(0, 0, 1280, 54);
  ctx.strokeStyle = 'rgba(255,211,92,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(1280, 54); ctx.stroke();
  glyph(ctx, 'heart', 34, 27, 0.55);
  txt(ctx, `${Math.max(0, g.hp)}/${g.maxHp}`, 66, 28, 24, g.hp <= 18 ? RED : INK, 'left');
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(196, 27, 13, 0, Math.PI * 2); ctx.fill();
  txt(ctx, 'G', 196, 28, 16, '#5d3f14');
  txt(ctx, String(g.gold), 216, 28, 24, GOLD, 'left');
  txt(ctx, g.floor ? `FLOOR ${g.floor}/${FLOORS}` : 'THE ROCK', 300, 28, 21, DIM, 'left');
  // relics
  g.relics.slice(0, 8).forEach((id, i) => {
    const x = 470 + i * 44;
    ctx.fillStyle = '#274b63';
    ctx.beginPath(); ctx.arc(x, 27, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, 27, 18, 0, Math.PI * 2); ctx.stroke();
    glyph(ctx, RELICS[id].art, x, 27, 0.42);
    if (view.mx > x - 18 && view.mx < x + 18 && view.my < 54) {
      ctx.fillStyle = 'rgba(5,13,24,0.95)';
      rr(ctx, x - 110, 58, 220, 58, 10); ctx.fill();
      ctx.strokeStyle = GOLD; rr(ctx, x - 110, 58, 220, 58, 10); ctx.stroke();
      txt(ctx, RELICS[id].name, x, 76, 17, GOLD);
      wrap(ctx, RELICS[id].desc, x, 96, 204, 14, INK, 17);
    }
  });
  txt(ctx, `SEED ${g.seed}`, 1064, 28, 16, DIM, 'right');
  button(ctx, 1080, 8, 92, 38, `DECK ${g.deck.length}`, 'deck', null, { view, size: 17 });
  button(ctx, 1180, 8, 88, 38, g.muted ? 'MUTED' : 'SOUND', 'mute', null, { view, size: 16 });
}

function statusPips(ctx, list, x, y) {
  let cx = x;
  for (const [label, color] of list) {
    ctx.font = 'bold 15px Arial';
    const w = ctx.measureText(label).width + 18;
    ctx.fillStyle = 'rgba(5,13,24,0.85)';
    rr(ctx, cx - w / 2, y - 13, w, 26, 8); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    rr(ctx, cx - w / 2, y - 13, w, 26, 8); ctx.stroke();
    txt(ctx, label, cx, y + 1, 15, color);
    cx += w + 8;
  }
}
function enemyStatuses(e) {
  const out = [];
  if (e.block > 0) out.push([`BLOCK ${e.block}`, BLUE]);
  if (e.str > 0) out.push([`STR +${e.str}`, '#ffb35c']);
  if (e.vuln > 0) out.push([`VULN ${e.vuln}`, '#ff9de2']);
  if (e.weak > 0) out.push([`WEAK ${e.weak}`, PURPLE]);
  if (e.salt > 0) out.push([`SALT ${e.salt}`, '#b8f0e0']);
  return out;
}
function intentBubble(ctx, e, x, y, t) {
  const move = e.intent;
  const label = intentLabel(move);
  const kindWord = move.kind === 'attack' ? 'ATTACK' : move.kind.toUpperCase();
  const w = 132, h = 56;
  const bob = Math.sin(t * 3 + x) * 3;
  ctx.fillStyle = move.kind === 'attack' ? 'rgba(120,32,24,0.94)' : 'rgba(20,44,68,0.94)';
  rr(ctx, x - w / 2, y + bob, w, h, 14); ctx.fill();
  ctx.strokeStyle = move.kind === 'attack' ? RED : BLUE; ctx.lineWidth = 3;
  rr(ctx, x - w / 2, y + bob, w, h, 14); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 10, y + h + bob); ctx.lineTo(x + 10, y + h + bob); ctx.lineTo(x, y + h + 14 + bob);
  ctx.closePath(); ctx.fill();
  if (move.kind === 'attack') {
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 46, y + 40 + bob); ctx.lineTo(x - 26, y + 16 + bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 38, y + 20 + bob); ctx.lineTo(x - 30, y + 32 + bob); ctx.stroke();
  } else if (move.kind === 'block') {
    glyph(ctx, 'shutter', x - 38, y + 28 + bob, 0.62);
  } else {
    txt(ctx, move.kind === 'buff' ? '▲' : '▼', x - 38, y + 28 + bob, 26,
      move.kind === 'buff' ? '#ffb35c' : PURPLE);
  }
  txt(ctx, label, x + 16, y + 21 + bob, label.length > 6 ? 21 : 27, '#ffffff');
  txt(ctx, kindWord, x + 16, y + 43 + bob, 14, DIM);
}

// ---------- combat ----------
function drawCombat(ctx, g, view) {
  sky(ctx, g);
  const c = g.combat;
  // beam cone(s)
  const lampX = 132, lampY = 168;
  const lanes = c.powers.twin ? [0, 1, 2] : [c.beamLane];
  for (const lane of lanes) {
    const tx = LANE_X[lane];
    const grad = ctx.createLinearGradient(lampX, lampY, tx, GROUND_Y);
    grad.addColorStop(0, 'rgba(255,230,150,0.55)');
    grad.addColorStop(1, 'rgba(255,211,92,0.13)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(lampX, lampY - 12);
    ctx.lineTo(tx + 118, GROUND_Y + 6);
    ctx.lineTo(tx - 118, GROUND_Y + 6);
    ctx.lineTo(lampX, lampY + 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,211,92,0.30)';
    ctx.beginPath(); ctx.ellipse(tx, GROUND_Y + 4, 122, 20, 0, 0, Math.PI * 2); ctx.fill();
  }
  lighthouse(ctx, g, lampX, lampY);
  // beam label on the lit lane
  const beamX = LANE_X[c.beamLane];
  ctx.fillStyle = 'rgba(93,63,20,0.92)';
  rr(ctx, beamX - 118, 108, 236, 40, 12); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
  rr(ctx, beamX - 118, 108, 236, 40, 12); ctx.stroke();
  txt(ctx, c.powers.twin ? 'BEAM: ALL LANES x2 DMG' : 'BEAM x2 DAMAGE HERE', beamX, 129, 19, GOLD);
  // lane markers
  for (let lane = 0; lane < 3; lane++) {
    txt(ctx, ['◀ LEFT', 'CENTER', 'RIGHT ▶'][lane], LANE_X[lane], GROUND_Y + 26, 15,
      beamLights(g, lane) ? GOLD : 'rgba(185,198,212,0.65)');
  }
  keeper(ctx, 292, GROUND_Y, g.time, false);
  txt(ctx, 'THE KEEPER', 292, GROUND_Y + 26, 16, INK);
  const pStats = [];
  if (c.playerBlock > 0) pStats.push([`BLOCK ${c.playerBlock}`, BLUE]);
  if (c.playerStr > 0) pStats.push([`STR +${c.playerStr}`, '#ffb35c']);
  if (c.playerWeak > 0) pStats.push([`WEAK ${c.playerWeak}`, PURPLE]);
  if (c.playerVuln > 0) pStats.push([`VULN ${c.playerVuln}`, '#ff9de2']);
  if (pStats.length) statusPips(ctx, pStats, 292 - (pStats.length - 1) * 46, 316);
  // powers
  const powerNames = Object.keys(c.powers).map((k) =>
    ({ energy: 'SECOND WICK', twin: 'TWIN LAMPS', draw: 'TIDE CHART', block: 'STORMGLASS', dynamo: 'DYNAMO' }[k]));
  powerNames.forEach((name, i) => {
    ctx.fillStyle = 'rgba(60,36,92,0.9)';
    rr(ctx, 196, 352 + i * 34, 192, 29, 9); ctx.fill();
    ctx.strokeStyle = PURPLE; ctx.lineWidth = 2;
    rr(ctx, 196, 352 + i * 34, 192, 29, 9); ctx.stroke();
    txt(ctx, name, 292, 367 + i * 34, 15, '#e6dbff');
  });
  // enemies
  c.enemies.forEach((e, idx) => {
    if (e.dead) return;
    const x = LANE_X[e.lane];
    const s = e.scale * 1.12;
    const targetable = g.selected !== null;
    if (targetable) {
      ctx.strokeStyle = `rgba(255,122,107,${0.65 + Math.sin(g.time * 6) * 0.3})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(x, GROUND_Y - 70 * s, 92 * s, 104 * s, 0, 0, Math.PI * 2); ctx.stroke();
    }
    drawCreature(ctx, e.art, x, GROUND_Y, s, g.time, e.hitT > 0);
    const topY = Math.max(158, GROUND_Y - (e.boss ? 268 : 196) * s);
    intentBubble(ctx, e, x, topY, g.time);
    txt(ctx, e.name, x, topY - 17, e.boss ? 24 : 21, e.elite || e.boss ? GOLD : INK);
    // hp bar
    const bw = 168, bx = x - bw / 2, by = GROUND_Y + 36;
    ctx.fillStyle = 'rgba(5,13,24,0.85)';
    rr(ctx, bx - 3, by - 3, bw + 6, 30, 8); ctx.fill();
    ctx.fillStyle = '#5d2320'; rr(ctx, bx, by, bw, 24, 6); ctx.fill();
    ctx.fillStyle = e.hp > e.maxHp * 0.35 ? '#c8433a' : '#e25822';
    rr(ctx, bx, by, bw * Math.max(0, e.hp / e.maxHp), 24, 6); ctx.fill();
    txt(ctx, `${Math.max(0, e.hp)} / ${e.maxHp}`, x, by + 13, 18, '#ffffff');
    const stats = enemyStatuses(e);
    if (stats.length) statusPips(ctx, stats, x - (stats.length - 1) * 44, GROUND_Y + 17);
    hits.push({ x: x - 100, y: topY, w: 200, h: GROUND_Y - topY + 30, action: 'enemy', data: idx });
  });
  // hand
  const hand = c.hand;
  const spacing = hand.length <= 5 ? 156 : Math.min(156, 720 / (hand.length - 1));
  const startX = 676 - spacing * (hand.length - 1) / 2;
  let hoverIdx = -1;
  hand.forEach((card, i) => {
    const cx = startX + i * spacing;
    if (view.mx > cx - 76 && view.mx < cx + 76 && view.my > 500) hoverIdx = i;
  });
  hand.forEach((card, i) => {
    const cx = startX + i * spacing;
    const lifted = i === hoverIdx || i === g.selected;
    const w = lifted ? 170 : 140;
    const cy = lifted ? 588 : 620;
    const rot = (i - (hand.length - 1) / 2) * 0.035;
    const affordable = CARDS[card.id].cost <= c.energy;
    const rect = drawCard(ctx, card, cx, cy, w,
      { rot: lifted ? 0 : rot, selected: i === g.selected, affordable, dim: !affordable });
    hits.push({ x: cx - 78, y: 512, w: 156, h: 208, action: 'card', data: i });
    ctx.fillStyle = 'rgba(5,13,24,0.85)';
    ctx.beginPath(); ctx.arc(cx + w / 2 - 13, cy - w * 0.7 + 13, 12, 0, Math.PI * 2); ctx.fill();
    txt(ctx, String(i + 1), cx + w / 2 - 13, cy - w * 0.7 + 14, 16, DIM);
    void rect;
  });
  // piles + energy + end turn
  pileIcon(ctx, 72, 626, c.drawPile.length, 'DRAW', BLUE);
  pileIcon(ctx, 1208, 626, c.discard.length, 'DISCARD', DIM);
  if (c.exhaust.length) txt(ctx, `EXHAUST ${c.exhaust.length}`, 1208, 700, 14, PURPLE);
  const ex = 188, ey = 566;
  const eGlow = ctx.createRadialGradient(ex, ey, 4, ex, ey, 58);
  eGlow.addColorStop(0, 'rgba(255,230,150,0.9)'); eGlow.addColorStop(1, 'rgba(255,211,92,0)');
  ctx.fillStyle = eGlow;
  ctx.beginPath(); ctx.arc(ex, ey, 58, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e25822';
  ctx.beginPath(); ctx.arc(ex, ey, 42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(ex, ey, 42, 0, Math.PI * 2); ctx.stroke();
  txt(ctx, `${c.energy}/${c.maxEnergy + (c.powers.energy ? 1 : 0)}`, ex, ey - 4, 34, '#ffffff');
  txt(ctx, 'ENERGY', ex, ey + 58, 16, GOLD);
  txt(ctx, `TURN ${c.turn}`, ex, ey - 62, 17, DIM);
  button(ctx, 1066, 514, 188, 58, 'END TURN ▸', 'endturn', null,
    { view, size: 27, color: '#7a2e1d' });
  txt(ctx, 'E / Space', 1160, 588, 15, DIM);
  if (g.selected !== null) {
    ctx.fillStyle = 'rgba(120,32,24,0.92)';
    rr(ctx, 440, 470, 400, 42, 12); ctx.fill();
    txt(ctx, 'CHOOSE A TARGET (click enemy, Esc cancels)', 640, 492, 18, '#fff3d6');
  }
}
function pileIcon(ctx, x, y, count, label, color) {
  ctx.fillStyle = '#1d2f42';
  rr(ctx, x - 38, y - 52, 76, 104, 10); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  rr(ctx, x - 38, y - 52, 76, 104, 10); ctx.stroke();
  glyph(ctx, 'lantern', x, y - 16, 0.72);
  txt(ctx, String(count), x, y + 28, 30, '#ffffff');
  txt(ctx, label, x, y + 66, 15, color);
}

// ---------- map ----------
const NODE_COLOR = { battle: '#c8433a', elite: '#8a2e6d', rest: '#3e8f7a', shop: '#b9822e', event: '#5d3a8a', boss: '#7a1d16' };
function nodeIcon(ctx, type, x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 22, r / 22);
  ctx.strokeStyle = '#fff3d6'; ctx.fillStyle = '#fff3d6'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  if (type === 'battle') {
    ctx.beginPath(); ctx.moveTo(-13, 13); ctx.lineTo(11, -13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13, 13); ctx.lineTo(-11, -13); ctx.stroke();
  } else if (type === 'elite' || type === 'boss') {
    ctx.beginPath(); ctx.arc(0, -4, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-8, 4, 16, 10);
    ctx.fillStyle = '#22303e';
    for (const dx of [-6, 6]) { ctx.beginPath(); ctx.arc(dx, -5, 3.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillRect(-1.5, 2, 3, 7);
  } else if (type === 'rest') {
    glyph(ctx, 'flame', 0, 0, 0.72);
  } else if (type === 'shop') {
    txt(ctx, 'G', 0, 1, 26, '#fff3d6');
  } else {
    txt(ctx, '?', 0, 1, 30, '#fff3d6');
  }
  ctx.restore();
}
function mapNodePos(node) {
  return { x: 300 + node.col * 520, y: 646 - node.floor * 44 };
}
function drawMap(ctx, g, view) {
  sky(ctx, g);
  lighthouse(ctx, g, 96, 210);
  ctx.fillStyle = 'rgba(10,24,40,0.72)';
  rr(ctx, 190, 66, 760, 636, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,92,0.45)'; ctx.lineWidth = 2;
  rr(ctx, 190, 66, 760, 636, 18); ctx.stroke();
  txt(ctx, 'THE CLIMB', 222, 94, 27, GOLD, 'left', 'Georgia');
  const avail = new Set(availableNodes(g).map((n) => n.id));
  // edges
  for (const row of g.floors) for (const node of row) {
    const a = mapNodePos(node);
    for (const nextId of node.next) {
      const next = g.floors.flat().find((n) => n.id === nextId);
      const b = mapNodePos(next);
      const live = node.id === g.currentId && avail.has(nextId);
      ctx.strokeStyle = live ? GOLD : 'rgba(185,198,212,0.4)';
      ctx.lineWidth = live ? 4 : 2.5;
      ctx.setLineDash(live ? [] : [6, 7]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const row of g.floors) for (const node of row) {
    const { x, y } = mapNodePos(node);
    const isAvail = avail.has(node.id);
    const isCurrent = node.id === g.currentId;
    const r = node.type === 'boss' ? 30 : 21;
    if (isAvail) {
      ctx.strokeStyle = `rgba(255,211,92,${0.7 + Math.sin(g.time * 5) * 0.3})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, r + 9 + Math.sin(g.time * 5) * 2.5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = node.visited && !isCurrent ? '#33404f' : NODE_COLOR[node.type];
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isCurrent ? '#ffffff' : isAvail ? GOLD : 'rgba(244,236,216,0.55)';
    ctx.lineWidth = isCurrent || isAvail ? 4 : 2.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    nodeIcon(ctx, node.type, x, y, r);
    if (node.visited && !isCurrent) txt(ctx, '✓', x + r - 2, y - r + 4, 19, GREEN);
    if (isCurrent) txt(ctx, '▼ YOU', x, y - r - 16, 16, '#ffffff');
    if (node.type === 'boss') txt(ctx, 'BOSS', x, y + r + 14, 15, RED);
    if (isAvail) hits.push({ x: x - 30, y: y - 30, w: 60, h: 60, action: 'node', data: node.id });
  }
  // legend / status panel
  ctx.fillStyle = 'rgba(10,24,40,0.85)';
  rr(ctx, 976, 66, 282, 470, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,92,0.45)'; ctx.lineWidth = 2;
  rr(ctx, 976, 66, 282, 470, 18); ctx.stroke();
  txt(ctx, 'ROOMS', 1117, 98, 24, GOLD, 'center', 'Georgia');
  Object.keys(NODE_TYPES).forEach((type, i) => {
    const y = 142 + i * 52;
    ctx.fillStyle = NODE_COLOR[type];
    ctx.beginPath(); ctx.arc(1024, y, 19, 0, Math.PI * 2); ctx.fill();
    nodeIcon(ctx, type, 1024, y, 19);
    txt(ctx, NODE_TYPES[type].label, 1056, y, 19, INK, 'left');
  });
  wrap(ctx, 'Click a glowing room to climb. The beam sweeps one lane each turn; attacks into its light deal DOUBLE.',
    1117, 462, 246, 15, DIM, 20);
  keeper(ctx, 1117, 700, g.time);
}

// ---------- reward / shop / rest / event / picker ----------
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,24,40,0.93)';
  rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 20); ctx.stroke();
}
function drawReward(ctx, g, view) {
  sky(ctx, g);
  lighthouse(ctx, g, 110, 200);
  panel(ctx, 250, 84, 780, 560);
  txt(ctx, g.reward.kind === 'elite' ? 'ELITE BROKEN — RICH SALVAGE' : 'STORM BROKEN', 640, 128, 34, GOLD, 'center', 'Georgia');
  txt(ctx, `+${g.reward.gold} GOLD salvaged`, 640, 168, 24, GOLD);
  if (g.reward.relic) {
    txt(ctx, `RELIC: ${RELICS[g.reward.relic].name} — ${RELICS[g.reward.relic].desc}`, 640, 202, 20, GREEN);
  }
  txt(ctx, 'Choose 1 card for your deck:', 640, 240, 23, INK);
  g.reward.cards.forEach((id, i) => {
    const cx = 400 + i * 240;
    const hover = view.mx > cx - 95 && view.mx < cx + 95 && view.my > 270 && view.my < 560;
    drawCard(ctx, { id, up: false }, cx, hover ? 404 : 416, hover ? 196 : 184);
    hits.push({ x: cx - 98, y: 272, w: 196, h: 288, action: 'reward', data: i });
  });
  button(ctx, 540, 576, 200, 52, 'SKIP CARD', 'reward', null, { view, size: 21 });
}
function drawShop(ctx, g, view) {
  sky(ctx, g);
  lighthouse(ctx, g, 96, 210);
  panel(ctx, 170, 70, 940, 600);
  txt(ctx, 'THE SALVAGE SKIFF', 640, 112, 34, GOLD, 'center', 'Georgia');
  txt(ctx, `You carry ${g.gold} gold. Prices are firm, the sea is not.`, 640, 148, 20, DIM);
  g.shop.cards.forEach((item, i) => {
    const cx = 330 + i * 208;
    drawCard(ctx, { id: item.id, up: false }, cx, 306, 168,
      { dim: item.sold, affordable: g.gold >= item.price });
    if (item.sold) txt(ctx, 'SOLD', cx, 306, 34, RED);
    else {
      button(ctx, cx - 62, 438, 124, 44, `${item.price} GOLD`, 'shopcard', i,
        { view, size: 19, disabled: g.gold < item.price });
    }
  });
  const s = g.shop;
  if (s.relic && !s.relicSold) {
    ctx.fillStyle = '#274b63';
    ctx.beginPath(); ctx.arc(300, 540, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(300, 540, 34, 0, Math.PI * 2); ctx.stroke();
    glyph(ctx, RELICS[s.relic].art, 300, 540, 0.85);
    txt(ctx, RELICS[s.relic].name, 348, 522, 21, GOLD, 'left');
    wrap(ctx, RELICS[s.relic].desc, 348, 548, 250, 15, DIM, 18, 'left');
    button(ctx, 620, 516, 150, 48, `${s.relicPrice} GOLD`, 'shoprelic', null,
      { view, size: 19, disabled: g.gold < s.relicPrice });
  } else txt(ctx, 'Relic sold. The skiff rocks on.', 430, 540, 19, DIM);
  button(ctx, 800, 516, 240, 48, `HEAL 22 HP · ${s.healPrice}G`, 'shopheal', null,
    { view, size: 19, disabled: g.gold < s.healPrice || g.hp >= g.maxHp });
  button(ctx, 800, 578, 240, 48, `BURN A CARD · ${s.removePrice}G`, 'shopremove', null,
    { view, size: 19, disabled: g.gold < s.removePrice });
  button(ctx, 250, 596, 220, 54, 'CLIMB ON ▸', 'leave', null, { view, size: 22 });
}
function drawRest(ctx, g, view) {
  sky(ctx, g);
  lighthouse(ctx, g, 150, 190);
  keeper(ctx, 360, 560, g.time);
  panel(ctx, 520, 130, 640, 440);
  txt(ctx, 'A SHELTERED LEDGE', 840, 182, 34, GOLD, 'center', 'Georgia');
  wrap(ctx, 'Out of the wind, the lamp steadies. Rest, or work by its light while the storm gathers above.',
    840, 228, 540, 20, DIM, 26);
  const heal = Math.round(g.maxHp * 0.35);
  button(ctx, 580, 300, 520, 92, `REST — heal ${heal} HP`, 'restheal', null, { view, size: 28 });
  button(ctx, 580, 416, 520, 92, 'TINKER — upgrade a card', 'restupgrade', null,
    { view, size: 28, color: '#274b63' });
  txt(ctx, `HP ${g.hp}/${g.maxHp} · Deck ${g.deck.length} cards`, 840, 544, 20, DIM);
}
function drawEvent(ctx, g, view) {
  sky(ctx, g);
  lighthouse(ctx, g, 120, 200);
  panel(ctx, 300, 96, 680, 528);
  txt(ctx, g.event.title, 640, 152, 32, GOLD, 'center', 'Georgia');
  wrap(ctx, g.event.text, 640, 206, 580, 21, INK, 28);
  g.event.choices.forEach((choice, i) => {
    const y = 300 + i * 104;
    const hover = view.mx > 370 && view.mx < 910 && view.my > y && view.my < y + 88;
    ctx.fillStyle = hover ? '#3a2c14' : '#16283e';
    rr(ctx, 370, y, 540, 88, 14); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
    rr(ctx, 370, y, 540, 88, 14); ctx.stroke();
    txt(ctx, `${i + 1}. ${choice.label}`, 640, y + 30, 24, '#fff3d6');
    txt(ctx, choice.sub, 640, y + 62, 18, DIM);
    hits.push({ x: 370, y, w: 540, h: 88, action: 'event', data: i });
  });
}
function drawPicker(ctx, g, view, title) {
  sky(ctx, g);
  panel(ctx, 90, 70, 1100, 590);
  txt(ctx, title, 640, 112, 30, GOLD, 'center', 'Georgia');
  const cols = 8, w = 122;
  g.deck.forEach((card, i) => {
    const cx = 190 + (i % cols) * 130;
    const cy = 238 + Math.floor(i / cols) * 186;
    if (cy > 640) return;
    drawCard(ctx, card, cx, cy, w);
    hits.push({ x: cx - 62, y: cy - 86, w: 124, h: 172, action: 'pick', data: i });
  });
  if (g.picker) button(ctx, 540, 606, 200, 46, 'CANCEL', 'pickcancel', null, { view, size: 19 });
}

// ---------- title / end ----------
function drawTitle(ctx, g, view) {
  sky(ctx, g);
  // sweeping beam across the title sea
  const lampX = 300, lampY = 250;
  const sweep = Math.sin(g.time * 0.45) * 0.5 + 0.5;
  const tx = 620 + sweep * 560;
  const grad = ctx.createLinearGradient(lampX, lampY, tx, 560);
  grad.addColorStop(0, 'rgba(255,230,150,0.6)'); grad.addColorStop(1, 'rgba(255,211,92,0.05)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(lampX, lampY - 14); ctx.lineTo(tx + 150, 580); ctx.lineTo(tx - 150, 580);
  ctx.lineTo(lampX, lampY + 16); ctx.closePath(); ctx.fill();
  lighthouse(ctx, g, lampX, lampY);
  keeper(ctx, 452, 560, g.time);
  txt(ctx, 'KEEP THE', 830, 128, 54, INK, 'center', 'Georgia');
  txt(ctx, 'LAST BEAM', 830, 196, 92, GOLD, 'center', 'Georgia');
  txt(ctx, 'A LIGHTHOUSE ROGUELIKE DECKBUILDER', 830, 252, 22, BLUE);
  wrap(ctx, 'The storm climbs your rock in three lanes. Your beam sweeps one lane each turn — ' +
    'cards aimed into its light deal DOUBLE damage. Rotate the beam, drag monsters into it, ' +
    'and reach the top before the light goes out.',
    830, 292, 620, 20, INK, 27);
  button(ctx, 680, 404, 300, 72, '▶  START THE CLIMB', 'start', null, { view, size: 27 });
  txt(ctx, `Seed ${g.seed} · 13 floors · elites, shops, rests, events · one Mother of Storms`,
    830, 506, 17, DIM);
  ctx.fillStyle = 'rgba(10,24,40,0.85)';
  rr(ctx, 560, 540, 620, 128, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,92,0.5)'; ctx.lineWidth = 2;
  rr(ctx, 560, 540, 620, 128, 14); ctx.stroke();
  txt(ctx, 'HOW TO PLAY', 870, 566, 19, GOLD);
  wrap(ctx, 'Click a card (or keys 1-5), then click a target. E / Space ends the turn. ' +
    'Enemy intent bubbles show their next move. Esc/P pause · M mute · D deck.',
    870, 594, 580, 17, DIM, 23);
}
function drawEnd(ctx, g, view) {
  const won = g.endInfo?.won;
  sky(ctx, g, won);
  lighthouse(ctx, g, 240, 230);
  if (won) {
    const grad = ctx.createLinearGradient(240, 230, 1100, 520);
    grad.addColorStop(0, 'rgba(255,230,150,0.55)'); grad.addColorStop(1, 'rgba(255,211,92,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(240, 216); ctx.lineTo(1180, 430); ctx.lineTo(1180, 600); ctx.lineTo(240, 246);
    ctx.closePath(); ctx.fill();
  }
  keeper(ctx, 420, 580, g.time);
  panel(ctx, 560, 84, 620, 552);
  txt(ctx, won ? 'DAWN BREAKS' : 'THE LIGHT GOES OUT', 870, 140, 44,
    won ? GOLD : RED, 'center', 'Georgia');
  wrap(ctx, won
    ? 'The Mother of Storms breaks on the rocks. Ships turn for home, guided by your beam.'
    : `The storm took the rock on floor ${g.endInfo?.floor || g.floor}. The sea keeps the lamp now.`,
    870, 192, 540, 20, INK, 27);
  const s = g.stats;
  const rows = [
    ['Floors climbed', `${Math.min(FLOORS, s.floors + (won ? 1 : 0))} / ${FLOORS}`],
    ['Storm creatures down', String(s.kills)],
    ['Elites broken', String(s.elites)],
    ['Cards played', String(s.cards)],
    ['Damage dealt', String(s.damage)],
    ['Turns taken', String(s.turns)],
    ['Deck size', String(g.deck.length)],
    ['Gold carried', String(g.gold)],
    ['Relics held', String(g.relics.length)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 252 + i * 29;
    txt(ctx, label, 640, y, 19, DIM, 'left');
    txt(ctx, value, 1020, y, 21, INK, 'right');
  });
  txt(ctx, `SCORE ${g.endInfo?.score ?? 0}`, 760, 552, 30, GOLD);
  ctx.fillStyle = '#5d3f14';
  ctx.beginPath(); ctx.arc(1010, 548, 40, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(1010, 548, 40, 0, Math.PI * 2); ctx.stroke();
  txt(ctx, g.endInfo?.grade || 'E', 1010, 550, 46, GOLD, 'center', 'Georgia');
  button(ctx, 700, 648, 340, 56, '↻  NEW RUN (R)', 'restart', null, { view, size: 24 });
}

// ---------- overlays + main ----------
function overlays(ctx, g, view) {
  if (g.bannerT > 0 && g.banner) {
    ctx.globalAlpha = Math.min(1, g.bannerT);
    ctx.fillStyle = 'rgba(5,13,24,0.78)';
    rr(ctx, 340, 150, 600, 74, 16); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
    rr(ctx, 340, 150, 600, 74, 16); ctx.stroke();
    txt(ctx, g.banner, 640, 188, 40, GOLD, 'center', 'Georgia');
    ctx.globalAlpha = 1;
  }
  if (g.msgT > 0 && g.message && g.screen !== 'title') {
    ctx.font = 'bold 19px Arial';
    const w = Math.min(920, ctx.measureText(g.message).width + 44);
    ctx.fillStyle = 'rgba(5,13,24,0.88)';
    rr(ctx, 640 - w / 2, 60, w, 40, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,211,92,0.6)'; ctx.lineWidth = 2;
    rr(ctx, 640 - w / 2, 60, w, 40, 12); ctx.stroke();
    txt(ctx, g.message, 640, 81, 19, INK);
  }
  // floaters + particles
  for (const p of g.particles) {
    const baseX = p.side === 'player' ? 292 : LANE_X[p.lane];
    const k = p.t / p.life;
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(baseX + p.dx * k, 400 + p.dy * k + 130 * k * k, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  g.floaters.forEach((f, i) => {
    const baseX = (f.side === 'player' ? 292 : LANE_X[f.lane]) + ((i % 3) - 1) * 44;
    const k = f.t / f.life;
    ctx.globalAlpha = 1 - k * k;
    const y = 330 - k * 84 - (i % 3) * 30;
    ctx.font = `bold ${f.big ? 34 : 25}px Arial`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(5,13,24,0.9)';
    ctx.strokeText(f.text, baseX, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, baseX, y);
  });
  ctx.globalAlpha = 1;
  if (g.showDeck) {
    ctx.fillStyle = 'rgba(3,8,15,0.82)';
    ctx.fillRect(0, 0, 1280, 720);
    drawPicker(ctx, g, view, `YOUR DECK — ${g.deck.length} CARDS (D / Esc to close)`);
    hits.length = 0;
    button(ctx, 1090, 86, 120, 44, 'CLOSE', 'deck', null, { view, size: 18 });
  }
  if (g.paused) {
    ctx.fillStyle = 'rgba(3,8,15,0.78)';
    ctx.fillRect(0, 0, 1280, 720);
    panel(ctx, 440, 210, 400, 300);
    txt(ctx, 'PAUSED', 640, 268, 42, GOLD, 'center', 'Georgia');
    wrap(ctx, 'The lamp holds its breath. Esc / P to resume, M for sound, R for a new run from the end screen.',
      640, 322, 330, 18, DIM, 24);
    button(ctx, 530, 400, 220, 56, 'RESUME', 'pause', null, { view, size: 23 });
  }
}

export function render(ctx, g, view) {
  hits.length = 0;
  ctx.save();
  if (g.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  }
  if (g.screen === 'title') drawTitle(ctx, g, view);
  else if (g.screen === 'map') drawMap(ctx, g, view);
  else if (g.screen === 'combat') drawCombat(ctx, g, view);
  else if (g.screen === 'reward') drawReward(ctx, g, view);
  else if (g.screen === 'shop') drawShop(ctx, g, view);
  else if (g.screen === 'rest') drawRest(ctx, g, view);
  else if (g.screen === 'event') drawEvent(ctx, g, view);
  else if (g.screen === 'picker') {
    drawPicker(ctx, g, view,
      g.picker?.kind === 'remove' ? 'CHOOSE A CARD TO BURN FOR OIL' : 'CHOOSE A CARD TO UPGRADE');
  } else if (g.screen === 'end') drawEnd(ctx, g, view);
  ctx.restore();
  if (g.screen !== 'title') hud(ctx, g, view);
  overlays(ctx, g, view);
}
