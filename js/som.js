// Sons feitos na hora com Web Audio (nenhum arquivo de áudio para baixar).
let ctx = null, mestre = null, ruidoBuf = null;
let ligado = true, volume = 0.7;
let ambiente = null;

export function configurar(cfg) {
  ligado = cfg.ligado; volume = cfg.volume;
  if (mestre) mestre.gain.value = ligado ? volume : 0;
}

export function iniciar() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  mestre = ctx.createGain();
  mestre.gain.value = ligado ? volume : 0;
  const comp = ctx.createDynamicsCompressor();
  mestre.connect(comp); comp.connect(ctx.destination);
  ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
  const d = ruidoBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

export function suspender() { if (ctx && ctx.state === 'running') ctx.suspend(); }
export function retomar() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

function ruido(dur, freq, q, vol, tipo = 'bandpass', inicio = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + inicio;
  const s = ctx.createBufferSource(); s.buffer = ruidoBuf;
  const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(mestre);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}

function tom(f1, f2, dur, vol, tipo = 'square', inicio = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + inicio;
  const o = ctx.createOscillator(); o.type = tipo;
  o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(mestre); o.start(t); o.stop(t + dur + 0.02);
}

export const tocar = {
  ak() { ruido(0.09, 1800, 0.8, 0.35); tom(220, 90, 0.06, 0.12, 'square'); },
  escopeta() { ruido(0.22, 700, 0.6, 0.3); tom(120, 50, 0.15, 0.12, 'sawtooth'); },
  canhao() { ruido(0.6, 180, 0.5, 0.6, 'lowpass'); tom(90, 30, 0.5, 0.35, 'sine'); },
  explosao() { ruido(0.7, 300, 0.4, 0.5, 'lowpass'); tom(70, 25, 0.6, 0.3, 'sine'); },
  golpe() { ruido(0.15, 900, 1.5, 0.25, 'bandpass'); tom(300, 120, 0.1, 0.1, 'triangle'); },
  acerto() { tom(900, 600, 0.05, 0.08, 'square'); },
  semMunicao() { tom(140, 120, 0.08, 0.15, 'square'); },
  pegar() { tom(660, 990, 0.12, 0.15, 'triangle'); tom(990, 1320, 0.12, 0.12, 'triangle', 0.08); },
  dano() { tom(200, 80, 0.2, 0.2, 'sawtooth'); },
  robo() { const b = 500 + Math.random() * 400; tom(b, b * 1.5, 0.06, 0.07, 'square'); tom(b * 1.5, b, 0.06, 0.07, 'square', 0.07); },
  lamina() { ruido(0.2, 3000, 2, 0.15, 'highpass'); },
  aviso() { tom(500, 500, 0.12, 0.15, 'square'); tom(700, 700, 0.12, 0.15, 'square', 0.15); },
  investida() { ruido(0.5, 1200, 0.7, 0.25); tom(300, 900, 0.4, 0.1, 'sawtooth'); },
  bolaFogo() { ruido(1.4, 400, 0.5, 0.25, 'lowpass'); },
  arvore() { ruido(0.9, 250, 0.6, 0.4, 'lowpass'); tom(60, 30, 0.8, 0.3, 'sine', 0.1); },
  motor() { tom(60, 70, 0.3, 0.05, 'sawtooth'); },
  entrar() { tom(200, 400, 0.15, 0.15, 'square'); tom(400, 300, 0.1, 0.1, 'square', 0.15); },
  vitoria() { [523, 659, 784, 1046].forEach((f, i) => tom(f, f, 0.25, 0.18, 'triangle', i * 0.14)); },
  vida() { [440, 330, 220].forEach((f, i) => tom(f, f * 0.9, 0.2, 0.15, 'triangle', i * 0.15)); },
  clique() { tom(800, 600, 0.04, 0.08, 'triangle'); },
};

// Vento leve e passarinhos de vez em quando.
export function ambienteLigar() {
  if (!ctx || ambiente) return;
  const s = ctx.createBufferSource(); s.buffer = ruidoBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
  const g = ctx.createGain(); g.gain.value = 0.05;
  s.connect(f); f.connect(g); g.connect(mestre); s.start();
  const passaro = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    if (Math.random() < 0.5) { const b = 2200 + Math.random() * 1200; tom(b, b * 1.3, 0.08, 0.03, 'sine'); tom(b * 1.2, b, 0.08, 0.03, 'sine', 0.1); }
  }, 2500);
  ambiente = { s, passaro };
}

export function ambienteDesligar() {
  if (!ambiente) return;
  try { ambiente.s.stop(); } catch (e) {}
  clearInterval(ambiente.passaro); ambiente = null;
}
