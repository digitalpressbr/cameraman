// Modelos próprios feitos com formas geométricas arredondadas (nada baixado da internet).
import * as THREE from 'three';

const cacheMat = new Map();
export function mat(cor, opc = {}) {
  const chave = cor + JSON.stringify(opc);
  if (cacheMat.has(chave)) return cacheMat.get(chave);
  let m;
  if (opc.brilho) {
    m = new THREE.MeshBasicMaterial({ color: cor, transparent: !!opc.transparente, opacity: opc.opacidade ?? 1, depthWrite: !opc.transparente, blending: opc.aditivo ? THREE.AdditiveBlending : THREE.NormalBlending, side: opc.dupla ? THREE.DoubleSide : THREE.FrontSide, fog: opc.fog ?? true });
  } else {
    m = new THREE.MeshStandardMaterial({
      color: cor, roughness: opc.rugosidade ?? 0.5, metalness: opc.metal ?? 0.3,
      flatShading: !!opc.facetado, emissive: opc.emissivo ?? 0x000000, emissiveIntensity: opc.emissivoForca ?? 1,
    });
  }
  cacheMat.set(chave, m);
  return m;
}

// Caixa de cantos arredondados (normais suaves nas bordas).
const cacheGeo = new Map();
export function caixaRedonda(l, a, p, r, seg = 3) {
  const chave = [l, a, p, r, seg].join(',');
  if (cacheGeo.has(chave)) return cacheGeo.get(chave);
  const g = new THREE.BoxGeometry(l, a, p, seg * 2, seg * 2, seg * 2);
  const pos = g.attributes.position, nor = g.attributes.normal;
  const hx = l / 2 - r, hy = a / 2 - r, hz = p / 2 - r;
  const v = new THREE.Vector3(), inn = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    inn.set(THREE.MathUtils.clamp(v.x, -hx, hx), THREE.MathUtils.clamp(v.y, -hy, hy), THREE.MathUtils.clamp(v.z, -hz, hz));
    d.subVectors(v, inn);
    if (d.lengthSq() > 1e-8) {
      d.normalize();
      pos.setXYZ(i, inn.x + d.x * r, inn.y + d.y * r, inn.z + d.z * r);
      nor.setXYZ(i, d.x, d.y, d.z);
    }
  }
  g.computeBoundingSphere();
  cacheGeo.set(chave, g);
  return g;
}

function malha(geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; }
const cap = (r, c, s = 6) => new THREE.CapsuleGeometry(r, c, 3, s);
const cil = (r1, r2, h, s = 12) => new THREE.CylinderGeometry(r1, r2, h, s);
const esf = (r, s = 12) => new THREE.SphereGeometry(r, s, Math.max(6, s * 0.75 | 0));

export const CORES = {
  metal: 0x2a2e35, metalClaro: 0x4a505a, terno: 0x23262c, ciano: 0x37e8ff, vermelho: 0xff3b3b,
  roxo: 0xb45cff, laranja: 0xff9a2a, oliva: 0x55613a, olivaEscuro: 0x3a4328, esteira: 0x1d1f22, madeira: 0x8a5a2b,
};

// ---------------- Cameraman (jogador e aliado)
export function criarCameraman(corLuz = CORES.ciano, corCorpo = CORES.terno) {
  const g = new THREE.Group();
  const mCorpo = mat(corCorpo, { metal: 0.25, rugosidade: 0.6 });
  const mMetal = mat(CORES.metal, { metal: 0.5, rugosidade: 0.35 });
  const mLuz = mat(corLuz, { brilho: true });

  const pernaE = malha(cap(0.1, 0.42), mCorpo, -0.13, 0.33, 0);
  const pernaD = malha(cap(0.1, 0.42), mCorpo, 0.13, 0.33, 0);
  const peE = malha(caixaRedonda(0.18, 0.1, 0.28, 0.04), mMetal, -0.13, 0.05, -0.04);
  const peD = malha(caixaRedonda(0.18, 0.1, 0.28, 0.04), mMetal, 0.13, 0.05, -0.04);
  const tronco = malha(cap(0.24, 0.32, 8), mCorpo, 0, 0.86, 0);
  tronco.scale.z = 0.75;
  const peito = malha(caixaRedonda(0.34, 0.3, 0.12, 0.05), mMetal, 0, 0.92, -0.14);
  const nucleo = malha(cil(0.06, 0.06, 0.03, 12), mLuz, 0, 0.93, -0.21); nucleo.rotation.x = Math.PI / 2;
  const gravata = malha(caixaRedonda(0.07, 0.2, 0.03, 0.015), mat(0xb02020), 0, 0.98, -0.205);
  const braçoE = new THREE.Group(); braçoE.position.set(-0.32, 1.08, 0);
  braçoE.add(malha(cap(0.08, 0.38), mCorpo, 0, -0.24, 0));
  braçoE.add(malha(esf(0.09, 8), mMetal, 0, -0.5, 0));
  const braçoD = new THREE.Group(); braçoD.position.set(0.32, 1.08, 0);
  braçoD.add(malha(cap(0.08, 0.38), mCorpo, 0, -0.24, 0));
  braçoD.add(malha(esf(0.09, 8), mMetal, 0, -0.5, 0));
  const pescoco = malha(cil(0.07, 0.09, 0.12, 8), mMetal, 0, 1.18, 0);

  // cabeça de câmera
  const cabeca = new THREE.Group(); cabeca.position.set(0, 1.38, 0);
  cabeca.add(malha(caixaRedonda(0.44, 0.32, 0.38, 0.07), mMetal));
  const lente = malha(cil(0.13, 0.15, 0.2, 16), mat(0x111317, { metal: 0.6, rugosidade: 0.2 }), 0, 0, -0.27);
  lente.rotation.x = Math.PI / 2; cabeca.add(lente);
  const vidro = malha(cil(0.095, 0.095, 0.02, 16), mLuz, 0, 0, -0.375); vidro.rotation.x = Math.PI / 2; cabeca.add(vidro);
  const anel = malha(new THREE.TorusGeometry(0.135, 0.018, 6, 20), mLuz, 0, 0, -0.33); cabeca.add(anel);
  cabeca.add(malha(esf(0.035, 8), mat(CORES.vermelho, { brilho: true }), 0.15, 0.13, -0.15));
  cabeca.add(malha(caixaRedonda(0.16, 0.08, 0.22, 0.03), mMetal, -0.05, 0.2, 0.02));

  g.add(pernaE, pernaD, peE, peD, tronco, peito, nucleo, gravata, braçoE, braçoD, pescoco, cabeca);
  g.userData = { pernaE, pernaD, braçoE, braçoD, cabeca };
  return g;
}

// Braços dobrados no cotovelo segurando uma arma com as duas mãos (aliado).
// Cada braço vai do ombro até o ponto de pegada; o cotovelo é calculado para o braço nunca atravessar
// o corpo nem a arma. A mão fica do lado de fora da peça, em cor clara, para se destacar.
function bracoAte(g, ombro, mao, a, b, polo, mManga, mJunta, mLuva) {
  const dir = new THREE.Vector3().subVectors(mao, ombro);
  const d = Math.min(dir.length(), a + b - 0.002); dir.normalize();
  const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
  const p = polo.clone().addScaledVector(dir, -polo.dot(dir)).normalize();
  const cot = ombro.clone().addScaledVector(dir, x).addScaledVector(p, h);
  const pulso = cot.clone().lerp(mao, 0.86);
  g.add(malha(esf(0.095, 8), mJunta, ombro.x, ombro.y, ombro.z));
  g.add(capEntre(ombro, cot, 0.075, mManga, 8));
  g.add(malha(esf(0.07, 8), mJunta, cot.x, cot.y, cot.z));
  g.add(capEntre(cot, pulso, 0.062, mManga, 8));
  g.add(malha(esf(0.066, 8), mLuva, mao.x, mao.y, mao.z));
}
export function armarAliado(g, corCorpo) {
  const u = g.userData;
  u.braçoE.visible = false; u.braçoD.visible = false;
  const conj = new THREE.Group(); g.add(conj);
  const mManga = mat(corCorpo, { metal: 0.25, rugosidade: 0.6 });
  const mJunta = mat(CORES.metalClaro, { metal: 0.5, rugosidade: 0.4 });
  const mLuva = mat(0x9aa3ad, { metal: 0.55, rugosidade: 0.32 });
  // escopeta debaixo do braço direito, apontando para a frente e um pouco para dentro
  const esc = criarEscopeta(); esc.scale.setScalar(0.8);
  const giro = 0.35, base = V(0.19, 1.0, -0.25);
  esc.position.copy(base); esc.rotation.y = giro; conj.add(esc);
  const naArma = (x, y, z) => V(base.x + (x * Math.cos(giro) + z * Math.sin(giro)) * 0.8, base.y + y * 0.8, base.z + (-x * Math.sin(giro) + z * Math.cos(giro)) * 0.8);
  const maoD = naArma(0.075, -0.07, 0.0);        // mão direita por fora da coronha, perto do gatilho
  const maoE = naArma(-0.085, -0.09, -0.35);     // mão esquerda por fora da bomba
  bracoAte(conj, V(0.32, 1.08, 0), maoD, 0.3, 0.3, V(0.6, -0.5, 0.6), mManga, mJunta, mLuva);
  bracoAte(conj, V(-0.32, 1.08, 0), maoE, 0.36, 0.38, V(-0.5, -0.85, 0.1), mManga, mJunta, mLuva);
  u.conjunto = conj;
  u.boca = naArma(0, 0, -0.72);
  return conj;
}

export function criarEscopeta() {
  const g = new THREE.Group();
  const mMetal = mat(0x1b1d21, { metal: 0.6, rugosidade: 0.3 });
  const mMad = mat(CORES.madeira, { metal: 0, rugosidade: 0.7 });
  const cano = malha(cil(0.03, 0.03, 0.7, 8), mMetal, 0, 0, -0.35); cano.rotation.x = Math.PI / 2;
  const cano2 = malha(cil(0.025, 0.025, 0.55, 8), mMetal, 0, -0.05, -0.3); cano2.rotation.x = Math.PI / 2;
  const coronha = malha(caixaRedonda(0.07, 0.12, 0.32, 0.03), mMad, 0, -0.04, 0.12);
  const bomba = malha(caixaRedonda(0.08, 0.08, 0.18, 0.03), mMad, 0, -0.06, -0.35);
  g.add(cano, cano2, coronha, bomba);
  return g;
}

// ---------------- Inimigo pequeno: robô voador com tela de TV e duas lâminas
export function criarDrone() {
  const g = new THREE.Group();
  const mMetal = mat(CORES.metal, { metal: 0.5, rugosidade: 0.35 });
  const corpo = malha(caixaRedonda(0.62, 0.46, 0.4, 0.09), mMetal);
  const tela = malha(new THREE.PlaneGeometry(0.46, 0.32), mat(0x3cff9a, { brilho: true }), 0, 0, -0.205);
  tela.rotation.y = Math.PI;
  const olhoE = malha(new THREE.PlaneGeometry(0.1, 0.06), mat(0x0a2a18, { brilho: true }), -0.1, 0.03, -0.21); olhoE.rotation.y = Math.PI;
  const olhoD = olhoE.clone(); olhoD.position.x = 0.1;
  const antena = malha(cil(0.012, 0.012, 0.22, 5), mMetal, 0.12, 0.33, 0);
  const ponta = malha(esf(0.035, 6), mat(CORES.vermelho, { brilho: true }), 0.12, 0.45, 0);
  const anel = malha(new THREE.TorusGeometry(0.2, 0.04, 6, 16), mat(CORES.laranja, { brilho: true }), 0, -0.3, 0);
  anel.rotation.x = Math.PI / 2;
  const mLam = mat(CORES.ciano, { brilho: true });
  const braçoE = new THREE.Group(); braçoE.position.set(-0.36, -0.05, 0);
  braçoE.add(malha(cap(0.05, 0.18, 5), mMetal, 0, -0.08, 0));
  const lamE = malha(caixaRedonda(0.03, 0.06, 0.55, 0.012, 1), mLam, 0, -0.2, -0.25); braçoE.add(lamE);
  const braçoD = braçoE.clone(); braçoD.position.x = 0.36;
  g.add(corpo, tela, olhoE, olhoD, antena, ponta, anel, braçoE, braçoD);
  g.userData = { tela, braçoE, braçoD, anel };
  return g;
}

// ---------------- Chefe da fase 1: TV Man Roxo Menor
// Inspirado na referência (fase-01): armadura preta pesada, ombreiras grandes, TV preta com chiado roxo,
// antenas atrás, lâminas roxas curvas nos antebraços e nas costas. Modelo próprio, só formas geométricas.
function laminaCurva(comp, larg, curva) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(comp * 0.45, curva * 0.2, comp, curva);           // borda de fora até a ponta
  s.quadraticCurveTo(comp * 0.5, curva * 0.1 + larg * 0.9, 0, larg);   // borda de dentro, mais fina
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, -larg / 2, -0.025);
  return g;
}

let _texChiado = null;
export function texturaChiado() {
  if (_texChiado) return _texChiado;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const x = c.getContext('2d'); const img = x.createImageData(64, 64);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 120 + Math.random() * 135;
    img.data[i] = v; img.data[i + 1] = v * 0.85; img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.5, 0.5);
  _texChiado = t;
  return t;
}

export function criarTVManRoxo() {
  const g = new THREE.Group();
  const mArm = mat(0x1d1e23, { metal: 0.55, rugosidade: 0.45 });
  const mArm2 = mat(0x2b2d34, { metal: 0.5, rugosidade: 0.5 });
  const mRoxo = mat(0xb14dff, { brilho: true, dupla: true });
  const mJato = mat(0xc77dff, { brilho: true, transparente: true, opacidade: 0.85 });

  const corpo = new THREE.Group(); g.add(corpo);
  // pernas com joelheiras, terminando em jatos (ele voa baixo)
  for (const lado of [-1, 1]) {
    corpo.add(malha(cap(0.15, 0.42), mArm, 0.21 * lado, 0.66, 0));
    corpo.add(malha(caixaRedonda(0.26, 0.2, 0.2, 0.06), mArm2, 0.21 * lado, 0.72, -0.1));
    corpo.add(malha(caixaRedonda(0.26, 0.16, 0.34, 0.06), mArm2, 0.21 * lado, 0.28, -0.04));
    const jato = malha(cil(0.11, 0.02, 0.38, 8), mJato, 0.21 * lado, 0.02, 0); jato.rotation.x = Math.PI;
    corpo.add(jato);
  }
  // tronco blindado
  const tronco = malha(cap(0.42, 0.45, 10), mArm, 0, 1.3, 0); tronco.scale.z = 0.75; corpo.add(tronco);
  corpo.add(malha(caixaRedonda(0.78, 0.55, 0.22, 0.08), mArm2, 0, 1.42, -0.24));         // placa do peito
  corpo.add(malha(caixaRedonda(0.7, 0.14, 0.62, 0.05), mArm2, 0, 0.98, 0));              // cinto
  for (const lado of [-1, 1]) {                                                            // alças cruzadas
    const a = malha(caixaRedonda(0.08, 0.6, 0.04, 0.015, 1), mat(0x111216), 0.16 * lado, 1.35, -0.36); a.rotation.z = 0.35 * lado; corpo.add(a);
  }
  const fivela = malha(new THREE.TorusGeometry(0.06, 0.018, 6, 12), mRoxo, 0, 0.98, -0.32); corpo.add(fivela);
  for (let i = 0; i < 3; i++) {                                                            // pontas roxas do cinto
    const p = malha(new THREE.ConeGeometry(0.04, 0.26, 5), mRoxo, -0.12 + i * 0.12, 0.83, -0.3); p.rotation.x = Math.PI; corpo.add(p);
  }
  // costas: núcleo roxo e duas lâminas grandes em forma de asa
  const nucleo = malha(new THREE.TorusGeometry(0.2, 0.05, 6, 18), mRoxo, 0, 1.45, 0.33); corpo.add(nucleo);
  for (const lado of [-1, 1]) {
    const asa = malha(laminaCurva(1.6, 0.32, 0.6), mRoxo, 0.3 * lado, 1.6, 0.34);
    asa.rotation.set(0, lado > 0 ? -0.25 : Math.PI + 0.25, 0.65);
    corpo.add(asa);
  }
  // braços: ombreira grande, antebraço com manopla e lâmina curva (as duas lâminas do ataque)
  const braço = (lado) => {
    const b = new THREE.Group(); b.position.set(0.62 * lado, 1.62, 0);
    b.add(malha(caixaRedonda(0.5, 0.32, 0.5, 0.08), mArm2, 0.06 * lado, 0.12, 0));       // ombreira
    b.add(malha(cap(0.14, 0.35), mArm, 0, -0.28, 0));
    b.add(malha(caixaRedonda(0.3, 0.36, 0.3, 0.06), mArm2, 0, -0.62, 0));                 // manopla
    b.add(malha(esf(0.13, 8), mArm, 0, -0.86, 0));                                       // punho
    const lam = malha(laminaCurva(1.2, 0.22, 0.4 * lado), mRoxo, 0.17 * lado, -0.45, 0);
    lam.rotation.set(0, 0, -Math.PI / 2);                                                  // desce pelo lado de fora do antebraço e passa da mão
    b.add(lam);
    b.userData.lamina = lam;
    return b;
  };
  const braçoE = braço(-1), braçoD = braço(1);
  corpo.add(braçoE, braçoD);

  // cabeça de TV preta com chiado roxo
  const cabeca = new THREE.Group(); cabeca.position.set(0, 2.2, 0.02); corpo.add(cabeca);
  cabeca.add(malha(caixaRedonda(1.0, 0.74, 0.62, 0.07), mArm));
  cabeca.add(malha(caixaRedonda(1.06, 0.1, 0.66, 0.04), mArm2, 0, 0.36, 0));             // aba de cima
  cabeca.add(malha(caixaRedonda(0.84, 0.58, 0.06, 0.03), mat(0x0c0c10), 0, -0.02, -0.3));
  const telaMat = new THREE.MeshBasicMaterial({ map: texturaChiado(), color: 0xc070ff });
  const tela = malha(new THREE.PlaneGeometry(0.74, 0.5), telaMat, 0, -0.02, -0.335); tela.rotation.y = Math.PI; cabeca.add(tela);
  cabeca.add(malha(cil(0.018, 0.018, 0.75, 5), mArm2, 0.38, 0.7, 0.22));                // antena alta
  cabeca.add(malha(cil(0.018, 0.018, 0.45, 5), mArm2, -0.36, 0.55, 0.22));              // antena baixa
  cabeca.add(malha(caixaRedonda(0.26, 0.12, 0.12, 0.03, 1), mArm2, 0.38, 1.02, 0.22));

  g.scale.setScalar(1.35);
  g.userData = { corpo, braçoE, braçoD, telaMat, cabeca, chiado: telaMat.map };
  return g;
}

// ---------------- Tanque
export function criarTanque() {
  const g = new THREE.Group();
  const mOliva = mat(CORES.oliva, { metal: 0.35, rugosidade: 0.55 });
  const mOlivaE = mat(CORES.olivaEscuro, { metal: 0.35, rugosidade: 0.6 });
  const mEst = mat(CORES.esteira, { metal: 0.2, rugosidade: 0.8 });
  const mRoda = mat(0x3a3d42, { metal: 0.5, rugosidade: 0.4 });

  const casco = malha(caixaRedonda(2.5, 0.8, 4.4, 0.2), mOliva, 0, 0.95, 0);
  const frente = malha(caixaRedonda(2.4, 0.5, 1.0, 0.18), mOlivaE, 0, 0.85, -2.1); frente.rotation.x = -0.35;
  g.add(casco, frente);
  for (const lado of [-1, 1]) {
    const est = malha(caixaRedonda(0.62, 0.75, 4.8, 0.3), mEst, 1.45 * lado, 0.45, 0);
    g.add(est);
    for (let i = 0; i < 5; i++) {
      const r = malha(cil(0.26, 0.26, 0.1, 12), mRoda, 1.8 * lado, 0.42, -1.7 + i * 0.85); r.rotation.z = Math.PI / 2; g.add(r);
    }
    g.add(malha(caixaRedonda(0.7, 0.08, 4.6, 0.03), mOlivaE, 1.45 * lado, 0.86, 0));
  }
  const torre = new THREE.Group(); torre.position.set(0, 1.4, 0.3); g.add(torre);
  const domo = malha(esf(0.95, 14), mOliva, 0, 0.1, 0); domo.scale.set(1.15, 0.55, 1.25);
  const escotilha = malha(cil(0.35, 0.35, 0.1, 12), mOlivaE, 0.25, 0.6, 0.2);
  const cano = malha(cil(0.12, 0.14, 2.8, 10), mOlivaE, 0, 0.25, -1.9); cano.rotation.x = Math.PI / 2;
  const boca = malha(cil(0.18, 0.18, 0.3, 10), mEst, 0, 0.25, -3.25); boca.rotation.x = Math.PI / 2;
  torre.add(domo, escotilha, cano, boca);
  const luz = malha(esf(0.08, 6), mat(0xffe27a, { brilho: true }), 0.9, 1.15, -2.15);
  const luz2 = luz.clone(); luz2.position.x = -0.9;
  g.add(luz, luz2);
  g.userData = { torre, casco };
  return g;
}

// ---------------- Arma e mãos em primeira pessoa
export function criarAK() {
  const g = new THREE.Group();
  const mPreto = mat(0x26292e, { metal: 0.7, rugosidade: 0.25 });
  const mMad = mat(0x9a5f2c, { metal: 0, rugosidade: 0.65 });
  g.add(malha(caixaRedonda(0.07, 0.09, 0.42, 0.02), mPreto, 0, 0, -0.05));          // corpo
  g.add(malha(caixaRedonda(0.075, 0.07, 0.24, 0.025), mMad, 0, -0.01, -0.36));       // guarda-mão
  const cano = malha(cil(0.014, 0.014, 0.36, 8), mPreto, 0, 0.01, -0.6); cano.rotation.x = Math.PI / 2; g.add(cano);
  const tubo = malha(cil(0.016, 0.016, 0.24, 8), mPreto, 0, 0.05, -0.36); tubo.rotation.x = Math.PI / 2; g.add(tubo);
  g.add(malha(caixaRedonda(0.02, 0.06, 0.02, 0.008, 1), mPreto, 0, 0.05, -0.74));    // massa de mira
  const pente1 = malha(caixaRedonda(0.05, 0.16, 0.08, 0.015), mat(0x7a3d1a, { rugosidade: 0.6 }), 0, -0.12, -0.12); pente1.rotation.x = 0.25;
  const pente2 = malha(caixaRedonda(0.05, 0.14, 0.08, 0.015), mat(0x7a3d1a, { rugosidade: 0.6 }), 0, -0.24, -0.08); pente2.rotation.x = 0.6;
  g.add(pente1, pente2);
  const cabo = malha(caixaRedonda(0.05, 0.13, 0.06, 0.015), mPreto, 0, -0.1, 0.06); cabo.rotation.x = -0.35; g.add(cabo);
  const coronha = malha(caixaRedonda(0.06, 0.1, 0.3, 0.025), mMad, 0, -0.04, 0.3); coronha.rotation.x = -0.12; g.add(coronha);
  // clarão do disparo
  const clarao = malha(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: texturaClarao(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.01, -0.82);
  clarao.visible = false; g.add(clarao);
  g.userData = { clarao };
  return g;
}

// Mãos em primeira pessoa. Cores bem diferentes da arma (luva de aço claro, punho branco da camisa,
// manga azul-escura) para a mão nunca "sumir" dentro da AK. Os dedos ficam do lado de fora do cabo e do
// guarda-mão, com uma pequena folga, envolvendo a peça sem atravessá-la.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _cima = new THREE.Vector3(0, 1, 0);
function capEntre(a, b, r, m, seg = 6) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.0005, dir.length());
  const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 2, seg), m);
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(_cima, dir.normalize());
  return o;
}
function matMaos() {
  return {
    luva: mat(0x9aa3ad, { metal: 0.55, rugosidade: 0.32 }),
    junta: mat(0x606873, { metal: 0.5, rugosidade: 0.4 }),
    camisa: mat(0xeef0f2, { metal: 0, rugosidade: 0.85 }),
    manga: mat(0x323c4c, { metal: 0.1, rugosidade: 0.8 }),
    luz: mat(CORES.ciano, { brilho: true }),
  };
}
// punho da camisa + manga saindo do pulso na direção do corpo (some fora da tela)
function antebraco(g, M, pulso, dir) {
  dir = dir.clone().normalize();
  g.add(capEntre(pulso, pulso.clone().addScaledVector(dir, 0.045), 0.036, M.junta));
  g.add(capEntre(pulso.clone().addScaledVector(dir, 0.06), pulso.clone().addScaledVector(dir, 0.1), 0.045, M.camisa, 10));
  g.add(capEntre(pulso.clone().addScaledVector(dir, 0.13), pulso.clone().addScaledVector(dir, 0.9), 0.055, M.manga, 10));
}

// Mãos segurando a AK (filhas da arma: andam junto no recuo, no passo e na mira).
export function criarMaosAK() {
  const M = matMaos();
  // mão direita no cabo (o grupo acompanha a inclinação do cabo)
  const d = new THREE.Group(); d.position.set(0, -0.1, 0.06); d.rotation.x = -0.35;
  d.add(malha(caixaRedonda(0.028, 0.105, 0.082, 0.012, 2), M.luva, 0.044, -0.004, 0.01));      // palma, lado direito do cabo
  d.add(malha(caixaRedonda(0.004, 0.06, 0.018, 0.002, 1), M.luz, 0.059, 0.0, 0.012));          // filete de luz nas costas da mão
  for (let i = 0; i < 4; i++) {
    const y = 0.04 - i * 0.026, r = i === 3 ? 0.0095 : 0.011;
    d.add(capEntre(V(0.046, y, -0.026), V(0.032, y, -0.046), r, M.luva));                    // falange de cima
    d.add(malha(esf(r * 1.05, 6), M.junta, 0.03, y, -0.047));                                 // junta
    d.add(capEntre(V(0.024, y, -0.05), V(-0.026, y, -0.043), r, M.luva));                     // dedo dando a volta na frente
  }
  d.add(capEntre(V(0.04, 0.05, 0.046), V(-0.036, 0.046, 0.04), 0.012, M.luva));               // polegar por trás do cabo
  d.add(capEntre(V(-0.04, 0.046, 0.036), V(-0.041, 0.04, -0.005), 0.011, M.luva));            // ponta do polegar do lado esquerdo
  antebraco(d, M, V(0.05, -0.07, 0.05), V(0.5, -0.7, 1));

  // mão esquerda por baixo do guarda-mão: palma embaixo, dedos subindo pelo lado direito, polegar no esquerdo
  const e = new THREE.Group(); e.position.set(0, -0.01, -0.36);
  e.add(malha(caixaRedonda(0.07, 0.024, 0.1, 0.011, 2), M.luva, -0.006, -0.05, 0.005));
  e.add(malha(caixaRedonda(0.05, 0.004, 0.02, 0.002, 1), M.luz, -0.01, -0.063, 0.02));
  for (let i = 0; i < 4; i++) {
    const z = 0.035 - i * 0.023, r = i === 3 ? 0.0095 : 0.011;
    e.add(capEntre(V(0.03, -0.052, z), V(0.05, -0.03, z), r, M.luva));
    e.add(malha(esf(r * 1.05, 6), M.junta, 0.051, -0.028, z));
    e.add(capEntre(V(0.051, -0.022, z), V(0.05, 0.012, z - 0.004), r, M.luva));
  }
  e.add(capEntre(V(-0.036, -0.05, 0.04), V(-0.049, -0.03, 0.004), 0.012, M.luva));             // polegar
  antebraco(e, M, V(-0.022, -0.066, 0.055), V(0.17, -0.9, 1));
  // gira a mão em volta do guarda-mão: palma no lado esquerdo-de-baixo (o lado que a câmera vê),
  // dedos por baixo até o lado direito; um pouco afastada para não encostar nos cantos
  e.rotation.z = -0.9; e.position.x -= 0.007; e.position.y -= 0.006;
  return { d, e };
}

// Punho fechado com antebraço (golpe de perto e alavancas do tanque).
export function criarPunhoFechado(lado = -1) {
  const M = matMaos();
  const g = new THREE.Group();
  g.add(malha(caixaRedonda(0.085, 0.075, 0.085, 0.024, 2), M.luva));
  for (let i = 0; i < 4; i++) g.add(malha(esf(0.014, 6), M.junta, -0.03 + i * 0.02, 0.018, -0.045));   // nós dos dedos
  g.add(capEntre(V(0.045 * -lado, -0.012, 0.02), V(0.035 * -lado, -0.01, -0.035), 0.013, M.luva));      // polegar
  g.add(malha(caixaRedonda(0.004, 0.04, 0.03, 0.002, 1), M.luz, 0.044 * lado, 0.005, 0.01));
  antebraco(g, M, V(0, -0.02, 0.05), V(0.35 * lado, -0.45, 1));
  return g;
}

export function criarPainelTanque() {
  const g = new THREE.Group();
  const mPainel = mat(0x2b3122, { metal: 0.4, rugosidade: 0.6 });
  g.add(malha(caixaRedonda(1.2, 0.16, 0.4, 0.05), mPainel, 0, -0.42, -0.55));
  for (const x of [-0.35, 0.35]) {
    const mostr = malha(cil(0.07, 0.07, 0.02, 16), mat(0x9dff8a, { brilho: true }), x, -0.33, -0.55); g.add(mostr);
  }
  const alav = (lado) => {
    const a = new THREE.Group(); a.position.set(0.15 * lado, -0.36, -0.45); a.rotation.x = -0.4;
    a.add(malha(cap(0.018, 0.14, 4), mat(0x15171a), 0, 0.07, 0));
    a.add(malha(esf(0.028, 8), mat(0xc0392b), 0, 0.2, 0));                        // ponta vermelha da alavanca
    const p = criarPunhoFechado(lado); p.position.set(0, 0.13, 0.005); p.rotation.x = 0.4; p.scale.setScalar(0.85);
    a.add(p);
    return a;
  };
  const alavE = alav(-1), alavD = alav(1);
  g.add(alavE, alavD);
  const cano = malha(cil(0.045, 0.06, 2.6, 10), mat(CORES.olivaEscuro, { metal: 0.35, rugosidade: 0.6 }), 0, -0.36, -2.6); cano.rotation.x = Math.PI / 2;
  g.add(cano);
  g.userData = { alavE, alavD, cano };
  return g;
}

let _texClarao = null;
export function texturaClarao() {
  if (_texClarao) return _texClarao;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(0.3, 'rgba(255,200,80,0.9)'); gr.addColorStop(1, 'rgba(255,120,0,0)');
  x.fillStyle = gr;
  x.beginPath();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 12 : 31; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
  x.fill();
  _texClarao = new THREE.CanvasTexture(c);
  return _texClarao;
}

let _texFumaca = null;
export function texturaBola() {
  if (_texFumaca) return _texFumaca;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  _texFumaca = new THREE.CanvasTexture(c);
  return _texFumaca;
}
