// Floresta: chão, caminhos, árvores, pedras, caixas de munição, árvores que pegam fogo e caem.
import * as THREE from 'three';
import { mat, caixaRedonda, texturaBola } from './modelos.js';
import { tocar } from './som.js';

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
  // bifurcação: só UMA das árvores marcadas cai; o outro caminho fica sempre livre
  bifurcacao: {
    gatilhoZ: -47,
    arvores: [
      { x: -19.6, z: -90, ang: 0, ramo: 'esquerdo' },          // cai para +x, fecha o caminho da esquerda
      { x: 19.6, z: -90, ang: Math.PI, ramo: 'direito' },      // cai para -x, fecha o caminho da direita
    ],
  },
  arvoresDecorativas: [{ x: 13, z: -137, ang: 0, gatilhoZ: -126 }],    // cai para fora do caminho
  pedras: [{ x: 9, z: -194, r: 1.3 }, { x: -10, z: -207, r: 1.5 }, { x: -6, z: -40, r: 1.1 }],
  caixas: [
    { tipo: 'ak', x: 2, z: -12 }, { tipo: 'ak', x: -1, z: -36 }, { tipo: 'canhao', x: 6, z: -31 },
    { tipo: 'ak', x: 3, z: -64 }, { tipo: 'ak', x: -14, z: -103 }, { tipo: 'ak', x: 14, z: -103 },
    { tipo: 'canhao', x: 3, z: -119 }, { tipo: 'ak', x: -3, z: -120 }, { tipo: 'ak', x: -8, z: -152 },
    { tipo: 'canhao', x: -1, z: -153 },
    { tipo: 'ak', x: 14, z: -192 }, { tipo: 'ak', x: -14, z: -195 }, { tipo: 'ak', x: 6, z: -214 }, { tipo: 'ak', x: -5, z: -184 },
    { tipo: 'canhao', x: 15, z: -207 }, { tipo: 'canhao', x: -15, z: -205 },
  ],
  ondas: [
    { gatilhoZ: -16, n: 2, x: 4, z: -44 },
    { gatilhoZ: -55, n: 2, x: 0, z: -82 },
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
        let lado = Math.sign(dx * nx + dz * nz) || 1;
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

  // ---------------- chão com o caminho de terra pintado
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
    const k = THREE.MathUtils.clamp(0.5 - d / 2.5, 0, 1);
    const ruido = (Math.sin(x * 0.7) * Math.cos(z * 0.53) + Math.sin(x * 0.23 + z * 0.31)) * 0.04;
    tmp.copy(cG).lerp(cC, k);
    tmp.r += ruido; tmp.g += ruido * 1.2; tmp.b += ruido * 0.5;
    cores[i * 3] = tmp.r; cores[i * 3 + 1] = tmp.g; cores[i * 3 + 2] = tmp.b;
    if (d > 1.5) pos.setY(i, Math.min(2.5, (d - 1.5) * 0.12) * (0.6 + 0.4 * Math.sin(x * 0.2 + z * 0.17)));
  }
  chaoGeo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  chaoGeo.computeVertexNormals();
  const chao = new THREE.Mesh(chaoGeo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mundo.objetos.add(chao);

  // ---------------- árvores de enfeite (instanciadas: poucas chamadas de desenho)
  const excl = [];
  for (const a of D.bifurcacao.arvores) excl.push(a);
  for (const a of D.arvoresDecorativas) excl.push(a);
  const pontos = [];
  const passo = qualidade.passoArvore;
  let semente = 7;
  const rnd = () => { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; };
  for (let x = -62; x <= 62; x += passo) {
    for (let z = -240; z <= 26; z += passo) {
      const px = x + (rnd() - 0.5) * passo * 0.9, pz = z + (rnd() - 0.5) * passo * 0.9;
      const d = mundo.distCaminho(px, pz);
      if (d < 1.6 || d > qualidade.faixaArvore) continue;
      if (rnd() > 1.1 - d / qualidade.faixaArvore * 0.5) continue;
      if (excl.some(a => Math.hypot(a.x - px, a.z - pz) < 2.8)) continue;
      // deixa livre a linha onde a árvore da bifurcação cai
      if (Math.abs(pz + 90) < 1.6 && Math.abs(px) < 20) continue;
      pontos.push({ x: px, z: pz, h: 0.8 + rnd() * 0.6, tipo: rnd() < 0.62 ? 0 : 1, cor: rnd() });
    }
  }
  const pinheiros = pontos.filter(p => p.tipo === 0), redondas = pontos.filter(p => p.tipo === 1);
  const mTronco = mat(0x5b3f28, { metal: 0, rugosidade: 0.9 });
  const mFolha = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const gTronco = new THREE.CylinderGeometry(0.22, 0.34, 3, 6); gTronco.translate(0, 1.5, 0);
  const gCone1 = new THREE.ConeGeometry(2.3, 4.2, 7); gCone1.translate(0, 4.4, 0);
  const gCone2 = new THREE.ConeGeometry(1.7, 3.4, 7); gCone2.translate(0, 6.6, 0);
  const gBola = new THREE.IcosahedronGeometry(2.4, 0); gBola.translate(0, 4.8, 0);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v4 = new THREE.Vector3(), e4 = new THREE.Vector3();
  const cor = new THREE.Color();
  function instanciar(geo, material, lista, corFn) {
    const im = new THREE.InstancedMesh(geo, material, lista.length);
    lista.forEach((p, i) => {
      q4.setFromAxisAngle(v4.set(0, 1, 0), p.cor * 6.28);
      m4.compose(e4.set(p.x, 0, p.z), q4, v4.set(p.h, p.h, p.h));
      im.setMatrixAt(i, m4);
      if (corFn) im.setColorAt(i, corFn(p));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    mundo.objetos.add(im);
    return im;
  }
  const corPinho = p => cor.setHSL(0.30 + p.cor * 0.06, 0.45, 0.22 + p.cor * 0.08);
  const corRedonda = p => cor.setHSL(0.22 + p.cor * 0.08, 0.5, 0.27 + p.cor * 0.08);
  instanciar(gTronco, mTronco, pontos);
  instanciar(gCone1, mFolha, pinheiros, corPinho);
  instanciar(gCone2, mFolha, pinheiros, corPinho);
  instanciar(gBola, mFolha, redondas, corRedonda);
  mundo.qtdArvores = pontos.length;

  // pedras na beira do caminho (enfeite) e pedras de proteção (bloqueiam)
  const pedrasEnfeite = [];
  for (let i = 0; i < 70; i++) {
    const f = D.formas[(rnd() * D.formas.length) | 0];
    const t = rnd(), a = rnd() * 6.28;
    const bx = f.ax + (f.bx - f.ax) * t, bz = f.az + (f.bz - f.az) * t;
    const r = f.r + 0.6 + rnd() * 1.5;
    const px = bx + Math.cos(a) * r, pz = bz + Math.sin(a) * r;
    if (mundo.distCaminho(px, pz) < 0.4) continue;
    pedrasEnfeite.push({ x: px, z: pz, h: 0.3 + rnd() * 0.5, cor: rnd() });
  }
  const gPedra = new THREE.DodecahedronGeometry(1, 0); gPedra.scale(1, 0.6, 1);
  instanciar(gPedra, new THREE.MeshLambertMaterial({ color: 0x8a8f94, flatShading: true }), pedrasEnfeite);
  for (const p of D.pedras) {
    const m = new THREE.Mesh(gPedra, new THREE.MeshLambertMaterial({ color: 0x7d8186, flatShading: true }));
    m.position.set(p.x, p.r * 0.35, p.z); m.scale.set(p.r * 1.1, p.r * 1.3, p.r * 1.1); m.rotation.y = p.x;
    mundo.objetos.add(m);
    mundo.obstaculos.push({ t: 'c', ax: p.x, az: p.z, bx: p.x, bz: p.z, r: p.r, ativo: true });
  }

  // ---------------- árvores que pegam fogo
  function criarArvoreFogo(a, bloqueia) {
    const g = new THREE.Group(); g.position.set(a.x, 0, a.z);
    const giro = new THREE.Group(); g.add(giro);      // gira para cair
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 6, 7), new THREE.MeshLambertMaterial({ color: 0x5b3f28 }));
    tronco.position.y = 3;
    const fMat = new THREE.MeshLambertMaterial({ color: 0x2f5a2a, flatShading: true, emissive: 0x000000 });
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.6, 7), fMat); c1.position.y = 7;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.8, 7), fMat); c2.position.y = 9.8;
    giro.add(tronco, c1, c2);
    mundo.objetos.add(g);
    const comp = 12.6;
    const arv = {
      g, giro, fMat, tMat: tronco.material, x: a.x, z: a.z, ang: a.ang, bloqueia, estado: 'em pe', t: 0, gatilhoZ: a.gatilhoZ,
      obst: { t: 's', ax: a.x, az: a.z, bx: a.x + Math.cos(a.ang) * comp, bz: a.z - Math.sin(a.ang) * comp, r: 0.85, ativo: false },
      ramo: a.ramo,
    };
    mundo.obstaculos.push(arv.obst);
    mundo.arvoresFogo.push(arv);
    return arv;
  }
  mundo.arvoresBifurcacao = D.bifurcacao.arvores.map(a => criarArvoreFogo(a, true));
  for (const a of D.arvoresDecorativas) criarArvoreFogo(a, false);

  // escolhe qual ramo será fechado nesta tentativa (nunca os dois)
  mundo.sortearRamo = () => {
    mundo.ramoFechado = mundo.arvoresBifurcacao[Math.random() < 0.5 ? 0 : 1];
  };
  mundo.sortearRamo();

  const texBola = texturaBola();
  const mFogo = new THREE.SpriteMaterial({ map: texBola, color: 0xff8a20, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const mFumaca = new THREE.SpriteMaterial({ map: texBola, color: 0x444444, depthWrite: false, transparent: true, opacity: 0.5 });

  function lancarBola(arv) {
    arv.estado = 'mirada';
    const alvo = new THREE.Vector3(arv.x, 8, arv.z);
    const de = new THREE.Vector3(arv.x - 25, 55, arv.z - 30);
    const bola = new THREE.Group();
    const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), mat(0xffd25a, { brilho: true }));
    const brilho = new THREE.Sprite(mFogo); brilho.scale.setScalar(5);
    bola.add(nucleo, brilho);
    bola.position.copy(de);
    mundo.objetos.add(bola);
    mundo.bolas.push({ bola, de, alvo, t: 0, dur: 1.7, arv, rastro: 0 });
    tocar.bolaFogo();
  }

  function soltarChama(x, y, z, tam, vida, fumaca) {
    let ch = mundo.chamas.find(c => !c.ativa);
    if (!ch) {
      if (mundo.chamas.length >= qualidade.maxChamas) return;
      ch = { s: new THREE.Sprite(fumaca ? mFumaca : mFogo), ativa: false, fumaca };
      mundo.objetos.add(ch.s); mundo.chamas.push(ch);
    }
    ch.s.material = fumaca ? mFumaca : mFogo;
    ch.ativa = true; ch.t = 0; ch.vida = vida; ch.tam = tam; ch.s.visible = true;
    ch.s.position.set(x, y, z); ch.vy = fumaca ? 1.5 : 2.5;
  }
  mundo.soltarChama = soltarChama;

  // ---------------- caixas de munição
  const texAK = texturaRotulo('AK', '#ffd23f'), texCan = texturaRotulo('CANHÃO', '#ff7a3d');
  const gCaixa = caixaRedonda(0.9, 0.6, 0.6, 0.08, 2);
  const mAnel = new THREE.MeshBasicMaterial({ color: 0xffee88, transparent: true, opacity: 0.35, depthWrite: false });
  const gAnel = new THREE.RingGeometry(0.8, 1.05, 24); gAnel.rotateX(-Math.PI / 2);
  for (const cx of D.caixas) {
    const g = new THREE.Group();
    const tex = cx.tipo === 'ak' ? texAK : texCan;
    const corpo = new THREE.Mesh(gCaixa, new THREE.MeshLambertMaterial({ map: tex }));
    corpo.position.y = 0.75;
    const anel = new THREE.Mesh(gAnel, mAnel); anel.position.y = 0.05;
    g.add(corpo, anel); g.position.set(cx.x, 0, cx.z);
    mundo.objetos.add(g);
    mundo.caixas.push({ ...cx, g, corpo, ativa: true, volta: 0, qtd: cx.tipo === 'ak' ? 30 : 4 });
  }

  // ---------------- marcos de checkpoint (poste com luz)
  mundo.marcos = D.checkpoints.map(cp => {
    const g = new THREE.Group(); g.position.set(cp.x + 4.2, 0, cp.z);
    if (mundo.distCaminho(cp.x + 4.2, cp.z) < -0.5) g.position.x = cp.x - 4.2;
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.8, 6), mat(0x3a3d42));
    poste.position.y = 0.9;
    const luzM = new THREE.MeshBasicMaterial({ color: 0x777777 });
    const luz = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), luzM); luz.position.y = 1.9;
    g.add(poste, luz); mundo.objetos.add(g);
    return { luzM };
  });

  // ---------------- atualização por quadro
  mundo.atualizar = (dt, jog) => {
    // dispara as bolas de fogo quando o jogador passa do ponto (sempre longe dele)
    if (!mundo.bifDisparada && jog.z < D.bifurcacao.gatilhoZ) { mundo.bifDisparada = true; lancarBola(mundo.ramoFechado); }
    for (const a of mundo.arvoresFogo) {
      if (!a.bloqueia && a.estado === 'em pe' && jog.z < a.gatilhoZ) lancarBola(a);
    }
    for (let i = mundo.bolas.length - 1; i >= 0; i--) {
      const b = mundo.bolas[i];
      b.t += dt;
      const k = Math.min(1, b.t / b.dur);
      b.bola.position.lerpVectors(b.de, b.alvo, k);
      b.rastro -= dt;
      if (b.rastro <= 0) { b.rastro = 0.05; soltarChama(b.bola.position.x, b.bola.position.y, b.bola.position.z, 2.5, 0.5, false); }
      if (k >= 1) {
        mundo.objetos.remove(b.bola); mundo.bolas.splice(i, 1);
        b.arv.estado = 'queimando'; b.arv.t = 0;
        tocar.explosao();
        if (mundo.aoAcertarArvore) mundo.aoAcertarArvore(b.arv);
      }
    }
    for (const a of mundo.arvoresFogo) {
      if (a.estado === 'queimando' || a.estado === 'caindo' || a.estado === 'caida') a.t += dt;
      if (a.estado === 'queimando') {
        const pisca = 0.6 + Math.sin(a.t * 18) * 0.25;
        a.fMat.emissive.setRGB(pisca, pisca * 0.35, 0);
        if (Math.random() < dt * 12) soltarChama(a.x + (Math.random() - 0.5) * 3, 6 + Math.random() * 5, a.z + (Math.random() - 0.5) * 3, 2.2, 0.8, false);
        if (a.t > 2.2) { a.estado = 'caindo'; a.t = 0; tocar.arvore(); }
      } else if (a.estado === 'caindo') {
        const k = Math.min(1, a.t / 1.3);
        const ang = (k * k) * (Math.PI / 2 - 0.06);
        // gira em torno do eixo horizontal perpendicular à direção da queda
        a.giro.rotation.set(0, 0, 0);
        a.g.rotation.y = a.ang;
        a.giro.rotation.z = -ang;
        a.fMat.emissive.setRGB(0.5, 0.15, 0);
        if (k > 0.6 && a.bloqueia) a.obst.ativo = true;
        if (k >= 1) {
          a.estado = 'caida'; a.t = 0; a.obst.ativo = a.bloqueia; tocar.explosao();
          if (mundo.aoCairArvore) mundo.aoCairArvore(a);
        }
      } else if (a.estado === 'caida') {
        const k = Math.min(1, a.t / 4);
        a.fMat.color.setRGB(0.18 + (1 - k) * 0.1, 0.17, 0.15);
        a.fMat.emissive.setRGB(0.4 * (1 - k), 0.12 * (1 - k), 0);
        a.tMat.color.setRGB(0.15, 0.12, 0.1);
        if (a.t < 6 && Math.random() < dt * 5) {
          const u = Math.random() * 11;
          soltarChama(a.x + Math.cos(a.ang) * u, 0.8, a.z - Math.sin(a.ang) * u, 1.6, 1.2, a.t > 3);
        }
      }
    }
    for (const ch of mundo.chamas) {
      if (!ch.ativa) continue;
      ch.t += dt;
      const k = ch.t / ch.vida;
      if (k >= 1) { ch.ativa = false; ch.s.visible = false; continue; }
      ch.s.position.y += ch.vy * dt;
      ch.s.scale.setScalar(ch.tam * (ch.fumaca ? 0.6 + k : 1 - k * 0.6));
    }
    // caixas: giram e voltam 30 s depois de pegas
    for (const cx of mundo.caixas) {
      if (cx.ativa) { cx.corpo.rotation.y += dt * 1.2; cx.corpo.position.y = 0.75 + Math.sin(performance.now() * 0.003 + cx.x) * 0.08; }
      else { cx.volta -= dt; if (cx.volta <= 0) { cx.ativa = true; cx.g.visible = true; } }
    }
  };

  // recomeço da fase: árvores voltam a ficar em pé e um ramo é sorteado de novo
  mundo.reiniciar = () => {
    mundo.bifDisparada = false;
    for (const b of mundo.bolas) mundo.objetos.remove(b.bola);
    mundo.bolas.length = 0;
    for (const a of mundo.arvoresFogo) {
      a.estado = 'em pe'; a.t = 0; a.obst.ativo = false;
      a.giro.rotation.set(0, 0, 0); a.g.rotation.set(0, 0, 0);
      a.fMat.color.set(0x2f5a2a); a.fMat.emissive.set(0); a.tMat.color.set(0x5b3f28);
    }
    for (const ch of mundo.chamas) { ch.ativa = false; ch.s.visible = false; }
    for (const cx of mundo.caixas) { cx.ativa = true; cx.g.visible = true; }
    mundo.sortearRamo();
  };

  return mundo;
}

function texturaRotulo(txt, cor) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = cor; x.fillRect(0, 0, 128, 128);
  x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, 0, 128, 14); x.fillRect(0, 114, 128, 14);
  x.fillStyle = '#1b1b1b'; x.font = `bold ${txt.length > 3 ? 26 : 54}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(txt, 64, 66);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
