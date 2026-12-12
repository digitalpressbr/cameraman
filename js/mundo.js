// Floresta: céu, chão, caminhos, árvores, grama, pedras, caixas de munição, árvores que pegam fogo e caem.
import * as THREE from 'three';
import { mat, caixaRedonda, texturaBola } from './modelos.js';
import { tocar, fogo as somFogo } from './som.js';

const c = (x, z, r) => ({ t: 'c', ax: x, az: z, bx: x, bz: z, r });
const s = (ax, az, bx, bz, r) => ({ t: 's', ax, az, bx, bz, r });

// Desenho da fase 1 (as próximas fases reaproveitam este desenho com variações).
export const DESENHO_FASE1 = {
  formas: [
    c(0, 0, 9), s(0, 0, 4, -35, 5), c(4, -35, 11), s(4, -35, 0, -62, 5), c(0, -62, 8),
    s(0, -62, -14, -78, 4.6), s(-14, -78, -14, -102, 4.6), s(-14, -102, 0, -118, 4.6),
    s(0, -62, 14, -78, 4.6), s(14, -78, 14, -102, 4.6), s(14, -102, 0, -118, 4.6),
    c(0, -118, 9), s(0, -118, -5, -150, 5), c(-5, -150, 10), s(-5, -150, 0, -177, 5), c(0, -200, 24),
  ],
  inicio: { x: 0, z: 4 },
  tanque: { x: 9, z: -39, rumo: 0 },
  checkpoints: [{ x: 0, z: 3 }, { x: 3, z: -31 }, { x: 0, z: -60 }, { x: 0, z: -116 }, { x: -5, z: -147 }],
  entradaArena: { x: 0, z: -178 },
  arena: { x: 0, z: -200, r: 24 },
  // bifurcação: só UMA das árvores marcadas cai; o outro caminho fica sempre livre.
  // Elas ficam logo na entrada de cada caminho, bem na frente de quem chega, para a queda ser vista.
  bifurcacao: {
    gatilhoZ: -46,
    arvores: [
      { x: -12.54, z: -67.98, ang: 0.718, ramo: 'esquerdo' },             // cai atravessando o caminho da esquerda
      { x: 12.54, z: -67.98, ang: Math.PI - 0.718, ramo: 'direito' },     // cai atravessando o caminho da direita
    ],
  },
  arvoresDecorativas: [{ x: 12, z: -136, ang: 0, gatilhoZ: -122 }],      // cai para fora do caminho
  pedras: [{ x: 9, z: -194, r: 1.3 }, { x: -10, z: -207, r: 1.5 }, { x: -6, z: -40, r: 1.1 }],
  caixas: [
    { tipo: 'ak', x: 2, z: -12 }, { tipo: 'ak', x: -1, z: -36 }, { tipo: 'canhao', x: 6, z: -31 },
    { tipo: 'ak', x: 3, z: -58 }, { tipo: 'ak', x: -14, z: -103 }, { tipo: 'ak', x: 14, z: -103 },
    { tipo: 'canhao', x: 3, z: -119 }, { tipo: 'ak', x: -3, z: -120 }, { tipo: 'ak', x: -8, z: -152 },
    { tipo: 'canhao', x: -1, z: -153 },
    { tipo: 'ak', x: 14, z: -192 }, { tipo: 'ak', x: -14, z: -195 }, { tipo: 'ak', x: 6, z: -214 }, { tipo: 'ak', x: -5, z: -184 },
    { tipo: 'canhao', x: 15, z: -207 }, { tipo: 'canhao', x: -15, z: -205 },
  ],
  ondas: [
    { gatilhoZ: -16, n: 2, x: 4, z: -44 },
    { gatilhoZ: -72, n: 2, x: 0, z: -98 },
    { gatilhoZ: -110, n: 3, x: -3, z: -138 },
    { gatilhoZ: -146, n: 3, x: -3, z: -170 },
  ],
};

function pontoNoSegmento(px, pz, f, out) {
  const dx = f.bx - f.ax, dz = f.bz - f.az;
  const L = dx * dx + dz * dz;
  let t = L > 0 ? ((px - f.ax) * dx + (pz - f.az) * dz) / L : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  out.x = f.ax + dx * t; out.z = f.az + dz * t; out.t = t;
  return out;
}
const _q = { x: 0, z: 0, t: 0 };

// junta várias geometrias numa só (menos chamadas de desenho)
function juntar(lista) {
  const partes = lista.map(g => g.index ? g.toNonIndexed() : g);
  const total = partes.reduce((n, g) => n + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
  let o = 0;
  for (const g of partes) { pos.set(g.attributes.position.array, o); nor.set(g.attributes.normal.array, o); o += g.attributes.position.count * 3; }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  r.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return r;
}

export function criarMundo(cena, fase, qualidade) {
  const D = DESENHO_FASE1;
  const cen = fase.cenario;
  const mundo = {
    formas: D.formas, obstaculos: [], caixas: [], arvoresFogo: [], bolas: [], chamas: [],
    desenho: D, arena: D.arena, objetos: new THREE.Group(),
  };
  cena.add(mundo.objetos);

  // distância (com sinal) até a área andável: < 0 = dentro
  mundo.distCaminho = (x, z) => {
    let m = Infinity;
    for (const f of mundo.formas) { pontoNoSegmento(x, z, f, _q); const d = Math.hypot(x - _q.x, z - _q.z) - f.r; if (d < m) m = d; }
    return m;
  };

  // mantém um corpo de raio "e" dentro dos caminhos e fora dos obstáculos
  mundo.limitar = (p, e) => {
    prenderNaArea(p, e);
    for (const o of mundo.obstaculos) {
      if (!o.ativo) continue;
      pontoNoSegmento(p.x, p.z, o, _q);
      const min = o.r + e;
      const dx = p.x - _q.x, dz = p.z - _q.z, d = Math.hypot(dx, dz);
      if (d >= min) continue;
      if (o.t === 's' && _q.t > 0.001 && _q.t < 0.999) {
        // tronco caído: empurra para o lado de onde o corpo veio
        const sx = o.bx - o.ax, sz = o.bz - o.az, L = Math.hypot(sx, sz);
        const nx = -sz / L, nz = sx / L;
        const lado = Math.sign(dx * nx + dz * nz) || 1;
        p.x = _q.x + nx * lado * min; p.z = _q.z + nz * lado * min;
      } else if (d > 1e-4) {
        p.x = _q.x + dx / d * min; p.z = _q.z + dz / d * min;
      } else { p.x += min; }
    }
    prenderNaArea(p, e);
    return p;
  };
  function prenderNaArea(p, e) {
    let melhor = null, md = Infinity, mqx = 0, mqz = 0, mdist = 0;
    for (const f of mundo.formas) {
      pontoNoSegmento(p.x, p.z, f, _q);
      const dist = Math.hypot(p.x - _q.x, p.z - _q.z);
      const d = dist - f.r;
      if (d <= -e) return;
      if (d < md) { md = d; melhor = f; mqx = _q.x; mqz = _q.z; mdist = dist; }
    }
    if (!melhor || mdist < 1e-5) return;
    const k = (melhor.r - e) / mdist;
    p.x = mqx + (p.x - mqx) * k; p.z = mqz + (p.z - mqz) * k;
  }

  let semente = 7;
  const rnd = () => { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; };

  // ---------------- céu: cúpula com degradê, sol e nuvens (acompanha a câmera)
  const ceu = new THREE.Group(); mundo.ceu = ceu; mundo.objetos.add(ceu);
  {
    const g = new THREE.SphereGeometry(135, 20, 12);
    const corAlto = new THREE.Color(cen.ceu).lerp(new THREE.Color(0x2f7fd6), 0.55), corHor = new THREE.Color(cen.ceu).lerp(new THREE.Color(0xffffff), 0.55);
    const cores = new Float32Array(g.attributes.position.count * 3), t = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) {
      const k = THREE.MathUtils.clamp(g.attributes.position.getY(i) / 135, 0, 1);
      t.copy(corHor).lerp(corAlto, Math.pow(k, 0.6));
      cores[i * 3] = t.r; cores[i * 3 + 1] = t.g; cores[i * 3 + 2] = t.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    const cupula = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    cupula.renderOrder = -10; ceu.add(cupula); mundo.cupula = cupula;
    mundo.corHorizonte = corHor;
    const sol = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaBola(), color: 0xfff3c4, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    sol.position.set(48, 62, 30).normalize().multiplyScalar(125); sol.scale.setScalar(42); sol.renderOrder = -9; ceu.add(sol);
    const mNuvem = new THREE.SpriteMaterial({ map: texturaNuvem(), fog: false, depthWrite: false, transparent: true, opacity: 0.95, toneMapped: false });
    for (let i = 0; i < qualidade.nuvens; i++) {
      const n = new THREE.Sprite(mNuvem), a = rnd() * 6.28, y = 26 + rnd() * 40;
      n.position.set(Math.cos(a) * 118, y, Math.sin(a) * 118);
      const l = 38 + rnd() * 40; n.scale.set(l, l * 0.34, 1); n.renderOrder = -8; ceu.add(n);
    }
  }

  // ---------------- chão: terra do caminho pintada + textura de grãos
  const W = 130, H = 290, cx = 0, cz = -105;
  const chaoGeo = new THREE.PlaneGeometry(W, H, qualidade.chaoSeg[0], qualidade.chaoSeg[1]);
  chaoGeo.rotateX(-Math.PI / 2);
  chaoGeo.translate(cx, 0, cz);
  const cores = new Float32Array(chaoGeo.attributes.position.count * 3);
  const cG = new THREE.Color(cen.chao), cC = new THREE.Color(cen.caminho), tmp = new THREE.Color();
  const pos = chaoGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const d = mundo.distCaminho(x, z);
    const k = THREE.MathUtils.clamp(0.5 - d / 2.2, 0, 1);
    const ruido = (Math.sin(x * 0.7) * Math.cos(z * 0.53) + Math.sin(x * 0.23 + z * 0.31)) * 0.05;
    tmp.copy(cG).lerp(cC, k);
    tmp.r += ruido; tmp.g += ruido * 1.2; tmp.b += ruido * 0.5;
    tmp.multiplyScalar(1.25);                         // compensa a textura, que escurece um pouco
    cores[i * 3] = tmp.r; cores[i * 3 + 1] = tmp.g; cores[i * 3 + 2] = tmp.b;
    if (d > 1.5) pos.setY(i, Math.min(2.5, (d - 1.5) * 0.12) * (0.6 + 0.4 * Math.sin(x * 0.2 + z * 0.17)));
  }
  chaoGeo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  chaoGeo.computeVertexNormals();
  const texChao = texturaChao(); texChao.repeat.set(W / 5, H / 5);
  texChao.anisotropy = qualidade.anisotropia;
  const chao = new THREE.Mesh(chaoGeo, new THREE.MeshLambertMaterial({ vertexColors: true, map: texChao }));
  chao.receiveShadow = true;
  mundo.objetos.add(chao);

  // ---------------- árvores que caem: lista primeiro, para reservar o espaço delas
  const arvFogoDef = [
    ...D.bifurcacao.arvores.map(a => ({ ...a, bloqueia: true })),
    ...D.arvoresDecorativas.map(a => ({ ...a, bloqueia: false })),
  ];
  const COMP = 12.6;
  for (const a of arvFogoDef) { a.bx = a.x + Math.cos(a.ang) * COMP; a.bz = a.z - Math.sin(a.ang) * COMP; }
  const pertoDaQueda = (px, pz) => arvFogoDef.some(a => {
    pontoNoSegmento(px, pz, { ax: a.x, az: a.z, bx: a.bx, bz: a.bz }, _q);
    return Math.hypot(px - _q.x, pz - _q.z) < 2.6;
  });

  // ---------------- árvores de enfeite (instanciadas e separadas em faixas: o que está longe não é desenhado)
  const pontos = [];
  const passo = qualidade.passoArvore;
  for (let x = -62; x <= 62; x += passo) {
    for (let z = -240; z <= 26; z += passo) {
      const px = x + (rnd() - 0.5) * passo * 0.9, pz = z + (rnd() - 0.5) * passo * 0.9;
      const d = mundo.distCaminho(px, pz);
      if (d < 1.7 || d > qualidade.faixaArvore) continue;
      if (rnd() > 1.1 - d / qualidade.faixaArvore * 0.5) continue;
      if (pertoDaQueda(px, pz)) continue;
      pontos.push({ x: px, z: pz, h: 0.8 + rnd() * 0.65, tipo: rnd() < 0.6 ? 0 : 1, cor: rnd() });
    }
  }
  const mTronco = new THREE.MeshLambertMaterial({ color: 0x5b3f28 });
  const mFolha = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const gTronco = new THREE.CylinderGeometry(0.2, 0.38, 3.4, 7); gTronco.translate(0, 1.7, 0);
  const cone = (r, h, y, dx = 0, dz = 0) => { const g = new THREE.ConeGeometry(r, h, 8); g.translate(dx, y, dz); return g; };
  const gPinho = juntar([cone(2.5, 3.6, 4.3), cone(2.0, 3.2, 6.1, 0.1, 0.05), cone(1.35, 2.9, 7.9, -0.05, 0.1)]);
  const bola = (r, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, 0); g.scale(1, 0.85, 1); g.translate(x, y, z); return g; };
  const gCopa = juntar([bola(2.3, 0, 4.7, 0), bola(1.6, 1.3, 5.7, 0.4), bola(1.5, -1.2, 5.3, -0.6), bola(1.3, 0.2, 6.4, -0.9)]);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v4 = new THREE.Vector3(), e4 = new THREE.Vector3();
  const cor = new THREE.Color();
  function instanciar(geo, material, lista, corFn, opc = {}) {
    if (!lista.length) return null;
    const im = new THREE.InstancedMesh(geo, material, lista.length);
    lista.forEach((p, i) => {
      q4.setFromAxisAngle(v4.set(0, 1, 0), p.cor * 6.28);
      const sy = p.h * (opc.achatar ?? 1);
      m4.compose(e4.set(p.x, p.y ?? 0, p.z), q4, v4.set(p.h, sy, p.h));
      im.setMatrixAt(i, m4);
      if (corFn) im.setColorAt(i, corFn(p));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = !!opc.sombra; im.receiveShadow = !!opc.recebe;
    im.computeBoundingSphere();
    mundo.objetos.add(im);
    return im;
  }
  const corPinho = p => cor.setHSL(0.30 + p.cor * 0.07, 0.48, 0.2 + p.cor * 0.1);
  const corCopa = p => cor.setHSL(0.2 + p.cor * 0.1, 0.52, 0.26 + p.cor * 0.1);
  const corTronco = p => cor.setHSL(0.07, 0.4, 0.2 + p.cor * 0.08);
  const FAIXA = 45;
  const faixas = new Map();
  for (const p of pontos) { const k = Math.floor((30 - p.z) / FAIXA); if (!faixas.has(k)) faixas.set(k, []); faixas.get(k).push(p); }
  for (const lista of faixas.values()) {
    instanciar(gTronco, mTronco, lista, corTronco, { sombra: true });
    instanciar(gPinho, mFolha, lista.filter(p => p.tipo === 0), corPinho, { sombra: true });
    instanciar(gCopa, mFolha, lista.filter(p => p.tipo === 1), corCopa, { sombra: true });
  }
  mundo.qtdArvores = pontos.length;

  // ---------------- grama, moitas e flores na beira do caminho
  {
    const tufo = [];
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI / 3, ca = Math.cos(a), sa = Math.sin(a), l = 0.07, h = 0.26 + i * 0.06, inc = 0.1;
      tufo.push([-ca * l, 0, -sa * l], [ca * l, 0, sa * l], [-sa * inc, h, ca * inc]);
    }
    const gp = new Float32Array(tufo.flat()), gn = new Float32Array(27), gc = new Float32Array(27);
    for (let i = 0; i < 9; i++) { gn[i * 3 + 1] = 1; const topo = i % 3 === 2; gc[i * 3] = topo ? 1 : 0.55; gc[i * 3 + 1] = topo ? 1 : 0.6; gc[i * 3 + 2] = topo ? 1 : 0.55; }
    const gTufo = new THREE.BufferGeometry();
    gTufo.setAttribute('position', new THREE.BufferAttribute(gp, 3));
    gTufo.setAttribute('normal', new THREE.BufferAttribute(gn, 3));
    gTufo.setAttribute('color', new THREE.BufferAttribute(gc, 3));
    const mGrama = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const grama = [], moitas = [], flores = [];
    let tent = 0;
    while (grama.length < qualidade.grama && tent++ < qualidade.grama * 12) {
      const f = D.formas[(rnd() * D.formas.length) | 0], t = rnd(), a = rnd() * 6.28;
      const r = f.r - 1.2 + rnd() * 6.5;
      const px = f.ax + (f.bx - f.ax) * t + Math.cos(a) * r, pz = f.az + (f.bz - f.az) * t + Math.sin(a) * r;
      const d = mundo.distCaminho(px, pz);
      if (d < -1.3 || d > 5.5) continue;
      const y = d > 1.5 ? Math.min(2.5, (d - 1.5) * 0.12) * (0.6 + 0.4 * Math.sin(px * 0.2 + pz * 0.17)) : 0;
      grama.push({ x: px, z: pz, y, h: 0.7 + rnd() * 0.9, cor: rnd() });
      if (d > 0.7 && rnd() < 0.09) moitas.push({ x: px + 0.6, z: pz - 0.4, y: y + 0.15, h: 0.45 + rnd() * 0.45, cor: rnd() });
      if (d > -0.5 && rnd() < 0.07) flores.push({ x: px + 0.3, z: pz + 0.3, y: y + 0.32, h: 0.8 + rnd() * 0.6, cor: rnd() });
    }
    const FG = 60, fg = new Map();
    for (const p of grama) { const k = Math.floor((30 - p.z) / FG); if (!fg.has(k)) fg.set(k, []); fg.get(k).push(p); }
    for (const lista of fg.values()) instanciar(gTufo, mGrama, lista, p => cor.setHSL(0.25 + p.cor * 0.07, 0.5, 0.2 + p.cor * 0.1));
    const gMoita = new THREE.IcosahedronGeometry(0.75, 1);
    instanciar(gMoita, mFolha, moitas, p => cor.setHSL(0.29 + p.cor * 0.06, 0.5, 0.15 + p.cor * 0.07), { sombra: true, achatar: 0.75 });
    const paleta = [0xffe14a, 0xff7ab0, 0xffffff, 0xc59bff];
    instanciar(new THREE.SphereGeometry(0.075, 6, 5), new THREE.MeshLambertMaterial({ color: 0xffffff }), flores, p => cor.set(paleta[(p.cor * 4) | 0]));
  }

  // pedras na beira do caminho (enfeite) e pedras de proteção (bloqueiam)
  const pedrasEnfeite = [];
  for (let i = 0; i < 90; i++) {
    const f = D.formas[(rnd() * D.formas.length) | 0];
    const t = rnd(), a = rnd() * 6.28;
    const bx = f.ax + (f.bx - f.ax) * t, bz = f.az + (f.bz - f.az) * t;
    const r = f.r + 0.6 + rnd() * 1.5;
    const px = bx + Math.cos(a) * r, pz = bz + Math.sin(a) * r;
    if (mundo.distCaminho(px, pz) < 0.4 || pertoDaQueda(px, pz)) continue;
    pedrasEnfeite.push({ x: px, z: pz, h: 0.3 + rnd() * 0.6, cor: rnd() });
  }
  const gPedra = new THREE.DodecahedronGeometry(1, 0); gPedra.scale(1, 0.62, 1);
  const mPedra = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  instanciar(gPedra, mPedra, pedrasEnfeite, p => cor.setHSL(0.58, 0.05, 0.42 + p.cor * 0.18), { sombra: true });
  for (const p of D.pedras) {
    const m = new THREE.Mesh(gPedra, new THREE.MeshLambertMaterial({ color: 0x858a90, flatShading: true }));
    m.position.set(p.x, p.r * 0.35, p.z); m.scale.set(p.r * 1.1, p.r * 1.3, p.r * 1.1); m.rotation.y = p.x;
    m.castShadow = true; m.receiveShadow = true;
    mundo.objetos.add(m);
    mundo.obstaculos.push({ t: 'c', ax: p.x, az: p.z, bx: p.x, bz: p.z, r: p.r, ativo: true });
  }

  // ---------------- árvores que pegam fogo
  function criarArvoreFogo(a) {
    const g = new THREE.Group(); g.position.set(a.x, 0, a.z);
    const giro = new THREE.Group(); g.add(giro);      // gira para cair
    const tMat = new THREE.MeshLambertMaterial({ color: 0x5b3f28 });
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 6.4, 8), tMat);
    tronco.position.y = 3.2;
    const fMat = new THREE.MeshLambertMaterial({ color: 0x2f5a2a, flatShading: true, emissive: 0x000000 });
    const copa = new THREE.Mesh(juntar([cone(2.7, 4.4, 7.2), cone(2.1, 3.8, 9.4), cone(1.4, 3.2, 11.2)]), fMat);
    tronco.castShadow = copa.castShadow = true;
    giro.add(tronco, copa);
    mundo.objetos.add(g);
    const marca = new THREE.Mesh(new THREE.CircleGeometry(2.6, 16), new THREE.MeshBasicMaterial({ color: 0x15100b, transparent: true, opacity: 0, depthWrite: false }));
    marca.rotation.x = -Math.PI / 2; marca.position.set(a.x, 0.04, a.z); mundo.objetos.add(marca);
    const arv = {
      g, giro, fMat, tMat, marca, x: a.x, z: a.z, ang: a.ang, bloqueia: a.bloqueia, estado: 'em pe', t: 0, gatilhoZ: a.gatilhoZ,
      obst: { t: 's', ax: a.x, az: a.z, bx: a.bx, bz: a.bz, r: 0.85, ativo: false }, ramo: a.ramo, rangeu: false,
    };
    mundo.obstaculos.push(arv.obst);
    mundo.arvoresFogo.push(arv);
    return arv;
  }
  const todas = arvFogoDef.map(criarArvoreFogo);
  mundo.arvoresBifurcacao = todas.filter(a => a.bloqueia);

  // escolhe qual ramo será fechado nesta tentativa (nunca os dois)
  mundo.sortearRamo = () => { mundo.ramoFechado = mundo.arvoresBifurcacao[Math.random() < 0.5 ? 0 : 1]; };
  mundo.sortearRamo();

  // luz do fogo (uma só, vai para onde está queimando)
  const luzFogo = new THREE.PointLight(0xff8a30, 0, 38, 1.6);
  luzFogo.position.set(0, -50, 0); mundo.objetos.add(luzFogo); mundo.luzFogo = luzFogo;

  const texBola = texturaBola(), texCh = texturaChama();
  const mats = {
    fogo: new THREE.SpriteMaterial({ map: texCh, color: 0xffffff, depthWrite: false, transparent: true, toneMapped: false }),   // cor da própria textura: aparece laranja até contra o céu claro
    brasa: new THREE.SpriteMaterial({ map: texBola, color: 0xffd060, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    fumaca: new THREE.SpriteMaterial({ map: texBola, color: 0x55524e, depthWrite: false, transparent: true, opacity: 0.24 }),
    poeira: new THREE.SpriteMaterial({ map: texBola, color: 0xb59a78, depthWrite: false, transparent: true, opacity: 0.4 }),
  };
  const mBolaBrilho = new THREE.SpriteMaterial({ map: texBola, color: 0xff6a10, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false });

  function soltarChama(x, y, z, tam, vida, tipo = 'fogo') {
    if (tipo === true) tipo = 'fumaca'; else if (tipo === false) tipo = 'fogo';
    let ch = mundo.chamas.find(k => !k.ativa);
    if (!ch) {
      if (mundo.chamas.length >= qualidade.maxChamas) return;
      ch = { s: new THREE.Sprite(mats[tipo]), ativa: false };
      mundo.objetos.add(ch.s); mundo.chamas.push(ch);
    }
    ch.s.material = mats[tipo]; ch.tipo = tipo;
    ch.ativa = true; ch.t = 0; ch.vida = vida; ch.tam = tam; ch.s.visible = true;
    ch.s.position.set(x, y, z);
    ch.vy = tipo === 'fogo' ? 2.8 : tipo === 'brasa' ? 4 + Math.random() * 3 : tipo === 'poeira' ? 0.8 : 1.7;
    ch.vx = tipo === 'brasa' || tipo === 'poeira' ? (Math.random() - 0.5) * 4 : (Math.random() - 0.5) * 0.5;
    ch.vz = tipo === 'brasa' || tipo === 'poeira' ? (Math.random() - 0.5) * 4 : (Math.random() - 0.5) * 0.5;
  }
  mundo.soltarChama = soltarChama;

  function lancarBola(arv) {
    arv.estado = 'mirada';
    const alvo = new THREE.Vector3(arv.x, 8.5, arv.z);
    const de = new THREE.Vector3(arv.x * 0.3, 40, arv.z - 72);       // vem do céu, lá da frente
    const bola = new THREE.Group();
    const nucleo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff8a1e, fog: false, toneMapped: false }));
    const brilho = new THREE.Sprite(mBolaBrilho); brilho.scale.setScalar(11);
    bola.add(nucleo, brilho);
    bola.position.copy(de);
    mundo.objetos.add(bola);
    mundo.bolas.push({ bola, de, alvo, t: 0, dur: 2.3, arv, rastro: 0 });
    tocar.bolaFogo(2.3);
    if (mundo.aoLancarBola) mundo.aoLancarBola(arv);
  }

  // ---------------- caixas de munição (cada uma só pode ser pega uma vez por tentativa da fase)
  const texAK = texturaRotulo('AK', '#ffd23f'), texCan = texturaRotulo('CANHÃO', '#ff7a3d');
  const gCaixa = caixaRedonda(0.9, 0.6, 0.6, 0.08, 2);
  const mAnel = new THREE.MeshBasicMaterial({ color: 0xffee88, transparent: true, opacity: 0.35, depthWrite: false });
  const gAnel = new THREE.RingGeometry(0.8, 1.05, 24); gAnel.rotateX(-Math.PI / 2);
  for (const cxa of D.caixas) {
    const g = new THREE.Group();
    const corpo = new THREE.Mesh(gCaixa, new THREE.MeshLambertMaterial({ map: cxa.tipo === 'ak' ? texAK : texCan }));
    corpo.position.y = 0.75; corpo.castShadow = true;
    const anel = new THREE.Mesh(gAnel, mAnel); anel.position.y = 0.05;
    g.add(corpo, anel); g.position.set(cxa.x, 0, cxa.z);
    mundo.objetos.add(g);
    mundo.caixas.push({ ...cxa, g, corpo, ativa: true, qtd: cxa.tipo === 'ak' ? 30 : 4 });
  }

  // ---------------- marcos de checkpoint (poste com luz)
  mundo.marcos = D.checkpoints.map(cp => {
    const g = new THREE.Group(); g.position.set(cp.x + 4.2, 0, cp.z);
    if (mundo.distCaminho(cp.x + 4.2, cp.z) < -0.5) g.position.x = cp.x - 4.2;
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.8, 6), mat(0x3a3d42));
    poste.position.y = 0.9; poste.castShadow = true;
    const luzM = new THREE.MeshBasicMaterial({ color: 0x777777 });
    const luz = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), luzM); luz.position.y = 1.9;
    g.add(poste, luz); mundo.objetos.add(g);
    return { luzM };
  });

  // ---------------- atualização por quadro
  mundo.atualizar = (dt, jog, cam) => {
    if (cam) ceu.position.set(cam.x, 0, cam.z);
    const dist = a => Math.hypot(a.x - jog.x, a.z - jog.z);
    // dispara as bolas de fogo quando o jogador passa do ponto (sempre longe dele)
    if (!mundo.bifDisparada && jog.z < D.bifurcacao.gatilhoZ) { mundo.bifDisparada = true; lancarBola(mundo.ramoFechado); }
    for (const a of mundo.arvoresFogo) if (!a.bloqueia && a.estado === 'em pe' && jog.z < a.gatilhoZ) lancarBola(a);

    let luzX = 0, luzY = -50, luzZ = 0, luzF = 0, somF = 0;
    for (let i = mundo.bolas.length - 1; i >= 0; i--) {
      const b = mundo.bolas[i];
      b.t += dt;
      const k = Math.min(1, b.t / b.dur);
      b.bola.position.lerpVectors(b.de, b.alvo, k * k * 0.35 + k * 0.65);
      b.rastro -= dt;
      if (b.rastro <= 0) { b.rastro = 0.035; soltarChama(b.bola.position.x, b.bola.position.y, b.bola.position.z, 3.4, 0.7, 'fogo'); }
      luzX = b.bola.position.x; luzY = b.bola.position.y; luzZ = b.bola.position.z; luzF = 5;
      if (k >= 1) {
        mundo.objetos.remove(b.bola); mundo.bolas.splice(i, 1);
        const a = b.arv; a.estado = 'queimando'; a.t = 0;
        tocar.impactoFogo(dist(a));
        for (let n = 0; n < 14; n++) soltarChama(a.x + (Math.random() - 0.5) * 4, 6 + Math.random() * 5, a.z + (Math.random() - 0.5) * 4, 3.2, 0.9, n % 3 ? 'fogo' : 'brasa');
        if (mundo.aoAcertarArvore) mundo.aoAcertarArvore(a, dist(a));
      }
    }
    for (const a of mundo.arvoresFogo) {
      if (a.estado === 'em pe' || a.estado === 'mirada') continue;
      a.t += dt;
      const d = dist(a), perto = 1 / (1 + d / 16);
      if (a.estado === 'queimando') {
        const pisca = 0.65 + Math.sin(a.t * 19) * 0.2 + Math.random() * 0.1;
        a.fMat.emissive.setRGB(pisca, pisca * 0.34, 0.02);
        a.fMat.color.lerp(cor.set(0x3a2a14), dt * 0.5);
        if (Math.random() < dt * 22) soltarChama(a.x + (Math.random() - 0.5) * 3.4, 5.5 + Math.random() * 6, a.z + (Math.random() - 0.5) * 3.4, 2.6, 0.8, 'fogo');
        if (Math.random() < dt * 6) soltarChama(a.x + (Math.random() - 0.5) * 2, 9 + Math.random() * 3, a.z + (Math.random() - 0.5) * 2, 0.5, 1.4, 'brasa');
        if (Math.random() < dt * 5) soltarChama(a.x, 12, a.z, 3.5, 2.2, 'fumaca');
        luzX = a.x; luzY = 8; luzZ = a.z; luzF = Math.max(luzF, 4 + pisca * 2); somF = Math.max(somF, perto);
        if (!a.rangeu && a.t > 1.5) { a.rangeu = true; tocar.arvoreRangendo(d); }
        if (a.t > 2.8) { a.estado = 'caindo'; a.t = 0; }
      } else if (a.estado === 'caindo') {
        const k = Math.min(1, a.t / 1.4);
        const ang = (k * k) * (Math.PI / 2 - 0.05);
        a.g.rotation.y = a.ang;
        a.giro.rotation.z = -ang;
        a.fMat.emissive.setRGB(0.55, 0.17, 0);
        const topo = Math.sin(ang) * 9, alt = Math.cos(ang) * 9;
        if (Math.random() < dt * 16) soltarChama(a.x + Math.cos(a.ang) * topo, alt + 0.5, a.z - Math.sin(a.ang) * topo, 2.4, 0.7, 'fogo');
        luzX = a.x + Math.cos(a.ang) * topo * 0.7; luzY = alt * 0.6 + 2; luzZ = a.z - Math.sin(a.ang) * topo * 0.7; luzF = Math.max(luzF, 4); somF = Math.max(somF, perto);
        if (k > 0.55 && a.bloqueia) a.obst.ativo = true;
        if (k >= 1) {
          a.estado = 'caida'; a.t = 0; a.obst.ativo = a.bloqueia;
          tocar.arvoreCaiu(d);
          for (let n = 0; n < 12; n++) { const u = Math.random() * 12; soltarChama(a.x + Math.cos(a.ang) * u, 0.5, a.z - Math.sin(a.ang) * u, 3, 1.3, n % 2 ? 'poeira' : 'brasa'); }
          if (mundo.aoCairArvore) mundo.aoCairArvore(a, d);
        }
      } else if (a.estado === 'caida') {
        const k = Math.min(1, a.t / 12);              // fogo vai diminuindo em 12 s e vira brasa
        a.fMat.color.lerp(cor.set(0x24201c), dt * 0.6);
        a.fMat.emissive.setRGB(0.42 * (1 - k), 0.12 * (1 - k), 0);
        a.tMat.color.lerp(cor.set(0x1c1612), dt * 0.6);
        a.marca.material.opacity = Math.min(0.55, a.t * 0.2);
        if (Math.random() < dt * (14 * (1 - k) + 1.2)) {
          const u = 1 + Math.random() * 10.5;
          soltarChama(a.x + Math.cos(a.ang) * u + (Math.random() - 0.5), 0.9, a.z - Math.sin(a.ang) * u + (Math.random() - 0.5), 1.4 + (1 - k) * 1.2, 0.9, k < 0.85 ? 'fogo' : 'fumaca');
        }
        if (Math.random() < dt * 2.5) { const u = 2 + Math.random() * 9; soltarChama(a.x + Math.cos(a.ang) * u, 1.6, a.z - Math.sin(a.ang) * u, 2.4, 2.4, 'fumaca'); }
        if (k < 1) { luzX = a.x + Math.cos(a.ang) * 6; luzY = 2.2; luzZ = a.z - Math.sin(a.ang) * 6; luzF = Math.max(luzF, (3.2 + Math.random()) * (1 - k)); }
        somF = Math.max(somF, perto * Math.max(0.22, 1 - k));
      }
    }
    luzFogo.position.set(luzX, luzY, luzZ);
    luzFogo.intensity += (luzF * 14 - luzFogo.intensity) * Math.min(1, dt * 12);
    somFogo(somF);

    for (const ch of mundo.chamas) {
      if (!ch.ativa) continue;
      ch.t += dt;
      const k = ch.t / ch.vida;
      if (k >= 1) { ch.ativa = false; ch.s.visible = false; continue; }
      if (ch.tipo === 'brasa') ch.vy -= 6 * dt;
      ch.s.position.x += ch.vx * dt; ch.s.position.y += ch.vy * dt; ch.s.position.z += ch.vz * dt;
      const e = ch.tipo === 'fogo' ? ch.tam * (1 - k * 0.7) : ch.tipo === 'brasa' ? ch.tam * (1 - k) : ch.tam * (0.5 + k * 1.2);
      if (ch.tipo === 'fogo') ch.s.scale.set(e, e * 1.5, 1); else ch.s.scale.setScalar(Math.max(0.01, e));
    }
    // caixas giram no lugar
    const agora = performance.now() * 0.003;
    for (const cxa of mundo.caixas) if (cxa.ativa) { cxa.corpo.rotation.y += dt * 1.2; cxa.corpo.position.y = 0.75 + Math.sin(agora + cxa.x) * 0.08; }
  };

  return mundo;
}

function texturaRotulo(txt, cor) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = cor; x.fillRect(0, 0, 128, 128);
  x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, 0, 128, 14); x.fillRect(0, 114, 128, 14);
  x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 4; x.strokeRect(4, 4, 120, 120);
  x.fillStyle = '#1b1b1b'; x.font = `bold ${txt.length > 3 ? 26 : 54}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(txt, 64, 66);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// grãos, pedrinhas e riscos: dá textura ao chão sem pesar
function texturaChao() {
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const x = cv.getContext('2d');
  x.fillStyle = '#c9c9c9'; x.fillRect(0, 0, n, n);
  let sm = 11; const r = () => { sm = (sm * 16807) % 2147483647; return (sm - 1) / 2147483646; };
  for (let i = 0; i < 2600; i++) {
    const v = 150 + r() * 105 | 0; x.fillStyle = `rgba(${v},${v},${v},${0.25 + r() * 0.35})`;
    const s = 1 + r() * 3.5; x.fillRect(r() * n, r() * n, s, s);
  }
  for (let i = 0; i < 260; i++) {
    const v = 110 + r() * 60 | 0; x.strokeStyle = `rgba(${v},${v},${v},0.35)`; x.lineWidth = 1;
    const px = r() * n, py = r() * n; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 7, py - 3 - r() * 7); x.stroke();
  }
  for (let i = 0; i < 70; i++) {
    const v = 175 + r() * 70 | 0; x.fillStyle = `rgba(${v},${v},${v},0.55)`;
    x.beginPath(); x.ellipse(r() * n, r() * n, 2 + r() * 3, 1.5 + r() * 2, r() * 3, 0, 6.3); x.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function texturaNuvem() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
  const x = cv.getContext('2d');
  const blob = (px, py, r, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };
  blob(70, 58, 46, 0.9); blob(118, 44, 44, 0.95); blob(165, 54, 48, 0.9); blob(205, 62, 34, 0.8); blob(40, 66, 30, 0.75); blob(128, 66, 60, 0.6);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let _texChama = null;
function texturaChama() {
  if (_texChama) return _texChama;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 96;
  const x = cv.getContext('2d');
  x.translate(32, 60); x.scale(1, 1.45);
  const g = x.createRadialGradient(0, 4, 1, 0, 0, 24);
  g.addColorStop(0, 'rgba(255,240,170,1)'); g.addColorStop(0.3, 'rgba(255,190,60,0.95)'); g.addColorStop(0.65, 'rgba(255,110,20,0.6)'); g.addColorStop(1, 'rgba(230,50,0,0)');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, 24, 0, 6.3); x.fill();
  _texChama = new THREE.CanvasTexture(cv);
  return _texChama;
}
