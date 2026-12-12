// Procedural WebAudio: card snaps, beam hum, storm noise, no assets.

let ctx = null, master = null, ambientOn = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startAmbient();
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noise(dur, vol = 0.15, freq = 800, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}
function startAmbient() {
  if (!ctx || ambientOn) return;
  ambientOn = true;
  // Slow sea swell: looping filtered noise with a breathing gain.
  const len = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 3;
  }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.03;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start(); lfo.start();
  // A distant foghorn every so often, very quiet.
  const horn = () => {
    tone(98, 1.6, 'sine', 0.035);
    tone(147, 1.6, 'sine', 0.02);
    setTimeout(horn, 14000 + Math.random() * 12000);
  };
  setTimeout(horn, 6000);
}

export function playSfx(name, muted) {
  if (!ctx || muted) return;
  switch (name) {
    case 'card': noise(0.08, 0.12, 2400); tone(660, 0.07, 'triangle', 0.08); break;
    case 'hit': noise(0.14, 0.22, 500); tone(140, 0.14, 'square', 0.1, 70); break;
    case 'beamhit': tone(1180, 0.22, 'sawtooth', 0.1, 320); noise(0.2, 0.16, 3200); break;
    case 'beam': tone(440, 0.35, 'sine', 0.1, 880); break;
    case 'block': tone(220, 0.12, 'triangle', 0.14, 180); noise(0.06, 0.08, 1200); break;
    case 'hurt': tone(180, 0.2, 'sawtooth', 0.14, 80); noise(0.16, 0.16, 400); break;
    case 'kill': tone(520, 0.3, 'triangle', 0.16, 90); noise(0.3, 0.18, 700); break;
    case 'power': [392, 523, 659].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, null, i * 0.09)); break;
    case 'heal': [523, 659, 784].forEach((f, i) => tone(f, 0.3, 'sine', 0.1, null, i * 0.1)); break;
    case 'coin': tone(1320, 0.1, 'square', 0.07); tone(1760, 0.16, 'square', 0.07, null, 0.07); break;
    case 'relic': [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, null, i * 0.1)); break;
    case 'deny': tone(160, 0.14, 'square', 0.1, 120); break;
    case 'endturn': tone(330, 0.14, 'triangle', 0.1, 247); break;
    case 'fight': tone(196, 0.3, 'sawtooth', 0.1); tone(147, 0.4, 'sawtooth', 0.1, null, 0.12); break;
    case 'boss': [98, 98, 147, 98].forEach((f, i) => tone(f, 0.45, 'sawtooth', 0.16, null, i * 0.28)); break;
    case 'event': tone(587, 0.25, 'sine', 0.1); tone(440, 0.35, 'sine', 0.1, null, 0.16); break;
    case 'win': [523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, null, i * 0.11)); break;
    case 'victory': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.45, 'triangle', 0.13, null, i * 0.16)); break;
    case 'defeat': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'sine', 0.13, null, i * 0.3)); break;
  }
}
