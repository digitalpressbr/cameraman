// Tanque e AK-47 com silhueta e materiais mais próximos dos de verdade (modelos próprios, nada baixado).
import * as THREE from 'three';
import { caixaRedonda, texturaClarao } from './modelos.js';
import { tex } from './texturas.js';

const malha = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; };
const cil = (r1, r2, h, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s);
// cilindro deitado ao longo do eixo z (cano, tubo)
const girar = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const tubo = (r1, r2, comp, m, x, y, z, s = 14) => { const o = malha(cil(r1, r2, comp, s), m, x, y, z); o.rotation.x = Math.PI / 2; return o; };

// Peça recortada de perfil (vista de lado: z para a frente negativa, y para cima) e com espessura em x.
function perfil(pontos, espessura, bisel = 0) {
  const s = new THREE.Shape();
  pontos.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: espessura - bisel * 2, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 2, curveSegments: 4 });
  g.rotateY(-Math.PI / 2);                   // perfil vai para o plano z-y; a espessura fica em x
  g.translate(espessura / 2 - bisel, 0, 0);
  return g;
}

const cache = new Map();
function material(nome, fn) { if (!cache.has(nome)) cache.set(nome, fn()); return cache.get(nome); }
const mAco = (cor = 0x24272c, rug = 0.34) => material('aco' + cor + rug, () => new THREE.MeshStandardMaterial({ color: cor, map: tex.riscos(), metalness: 0.9, roughness: rug }));
const mMadeira = () => material('madeira', () => new THREE.MeshStandardMaterial({ map: tex.madeira(), metalness: 0, roughness: 0.42 }));
const mBaquelite = () => material('baquelite', () => new THREE.MeshStandardMaterial({ color: 0x5a2a16, map: tex.riscos(), metalness: 0.1, roughness: 0.38 }));
const mCamo = () => material('camo', () => { const t = tex.camuflagem(); t.repeat.set(0.3, 0.3); return new THREE.MeshStandardMaterial({ map: t, metalness: 0.3, roughness: 0.7 }); });
const mBorracha = () => material('borracha', () => new THREE.MeshStandardMaterial({ color: 0x131414, metalness: 0.1, roughness: 0.9 }));

// ---------------------------------------------------------------- AK-47
// Frente = -z. Medidas em metros; a origem fica no meio da caixa da culatra.
export function criarAK() {
  const g = new THREE.Group();
  const aco = mAco(), acoClaro = mAco(0x3a3e45, 0.4), mad = mMadeira(), baq = mBaquelite();
  // caixa da culatra e tampa abaulada com nervuras
  g.add(malha(perfil([[-0.135, -0.036], [0.15, -0.036], [0.15, 0.018], [0.135, 0.03], [-0.135, 0.03]], 0.034, 0.003), aco));
  const tampa = tubo(0.019, 0.019, 0.245, aco, 0, 0.03, 0.012, 12); tampa.scale.y = 0.72; g.add(tampa);
  for (let i = 0; i < 5; i++) g.add(malha(new THREE.BoxGeometry(0.036, 0.004, 0.006), acoClaro, 0, 0.0445, -0.07 + i * 0.045));
  // alça de mira, bloco do cano e tubo de gás
  g.add(malha(new THREE.BoxGeometry(0.03, 0.022, 0.06), aco, 0, 0.038, -0.165));
  g.add(malha(new THREE.BoxGeometry(0.012, 0.01, 0.07), aco, 0, 0.056, -0.165));
  g.add(malha(new THREE.BoxGeometry(0.008, 0.014, 0.006), aco, 0, 0.064, -0.135));
  g.add(tubo(0.0115, 0.0115, 0.2, aco, 0, 0.046, -0.29));
  g.add(malha(new THREE.BoxGeometry(0.026, 0.05, 0.03), aco, 0, 0.03, -0.39));               // bloco de gás
  // cano, vareta, massa de mira e boca cortada em ângulo
  g.add(tubo(0.0088, 0.0088, 0.5, aco, 0, 0.012, -0.385));
  g.add(tubo(0.0035, 0.0035, 0.36, acoClaro, 0, -0.006, -0.47, 6));
  g.add(malha(new THREE.BoxGeometry(0.012, 0.05, 0.02), aco, 0, 0.038, -0.585));
  for (const lado of [-1, 1]) g.add(malha(new THREE.BoxGeometry(0.003, 0.03, 0.022), aco, 0.011 * lado, 0.068, -0.585));
  g.add(malha(new THREE.BoxGeometry(0.003, 0.022, 0.003), acoClaro, 0, 0.068, -0.585));
  const boca = tubo(0.0125, 0.0125, 0.04, aco, 0, 0.012, -0.652, 12); g.add(boca);
  const corte = malha(cil(0.0125, 0.0125, 0.012, 12), aco, 0, 0.016, -0.676); corte.rotation.x = Math.PI / 2 - 0.5; g.add(corte);
  // guarda-mão de madeira (embaixo e em cima do tubo de gás)
  g.add(malha(perfil([[-0.345, -0.03], [-0.145, -0.037], [-0.145, 0.018], [-0.345, 0.018]], 0.046, 0.007), mad));
  const guardaCima = tubo(0.02, 0.02, 0.15, mad, 0, 0.047, -0.26, 10); guardaCima.scale.y = 0.85; g.add(guardaCima);
  // carregador curvo
  g.add(malha(perfil([[-0.103, -0.034], [-0.12, -0.1], [-0.152, -0.165], [-0.196, -0.218], [-0.13, -0.243], [-0.086, -0.182], [-0.054, -0.106], [-0.036, -0.034]], 0.027, 0.004), baq));
  for (let i = 0; i < 3; i++) { const n = malha(new THREE.BoxGeometry(0.029, 0.004, 0.058), aco, 0, -0.075 - i * 0.05, -0.083 - i * 0.022 - i * i * 0.006); n.rotation.x = 0.28 + i * 0.16; g.add(n); }
  // guarda-mato, gatilho, empunhadura e coronha
  const guarda = malha(new THREE.TorusGeometry(0.024, 0.0032, 6, 14, Math.PI), aco, 0, -0.036, 0.0); guarda.rotation.set(0, Math.PI / 2, Math.PI); g.add(guarda);
  const gatilho = malha(new THREE.BoxGeometry(0.006, 0.022, 0.005), aco, 0, -0.048, 0.004); gatilho.rotation.x = 0.3; g.add(gatilho);
  g.add(malha(perfil([[0.026, -0.034], [0.064, -0.034], [0.097, -0.148], [0.06, -0.156]], 0.03, 0.007), baq));
  g.add(malha(perfil([[0.15, 0.024], [0.15, -0.026], [0.41, -0.092], [0.425, -0.01], [0.39, 0.012]], 0.038, 0.009), mad));
  const soleira = malha(new THREE.BoxGeometry(0.04, 0.088, 0.008), aco, 0, -0.05, 0.422); soleira.rotation.x = -0.17; g.add(soleira);
  // alavanca de manejo e registro de tiro (lado direito)
  const alavanca = malha(cil(0.005, 0.005, 0.03, 8), acoClaro, 0.03, 0.02, -0.03); alavanca.rotation.z = Math.PI / 2; g.add(alavanca);
  g.add(malha(new THREE.BoxGeometry(0.003, 0.012, 0.11), acoClaro, 0.0185, 0.0, 0.05));
  // clarão do disparo
  const clarao = malha(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshBasicMaterial({ map: texturaClarao(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 0, 0.014, -0.72);
  clarao.visible = false; g.add(clarao);
  g.userData = { clarao };
  return g;
}

// ---------------------------------------------------------------- tanque
// Frente = -z. Casco com frente inclinada, esteiras com rodas, torre com canhão que sobe e desce.
export function criarTanque() {
  const g = new THREE.Group();
  const camo = mCamo(), aco = mAco(0x2a2d31, 0.5), acoEscuro = mAco(0x17181a, 0.55), borracha = mBorracha();
  // casco
  const casco = malha(perfil([[-2.32, 0.6], [-2.45, 0.86], [-1.5, 1.3], [1.95, 1.3], [2.3, 1.14], [2.22, 0.52], [-1.95, 0.42]], 1.9, 0.03), camo);
  g.add(casco);
  // paralamas e saias laterais
  for (const lado of [-1, 1]) {
    g.add(malha(new THREE.BoxGeometry(0.66, 0.06, 4.62), camo, 1.22 * lado, 1.06, -0.02));
    g.add(malha(new THREE.BoxGeometry(0.05, 0.34, 3.5), camo, 1.56 * lado, 0.87, 0.15));
    const frente = malha(new THREE.BoxGeometry(0.66, 0.05, 0.5), camo, 1.22 * lado, 0.96, -2.42); frente.rotation.x = -0.5; g.add(frente);
  }
  // esteiras: cinta de aço com sapatas (a textura rola quando o tanque anda) e rodas
  const cinta = new THREE.Shape();
  { const c = 1.95, r = 0.37; cinta.moveTo(-c, -r); cinta.lineTo(c, -r); cinta.absarc(c, 0, r, -Math.PI / 2, Math.PI / 2, false); cinta.lineTo(-c, r); cinta.absarc(-c, 0, r, Math.PI / 2, Math.PI * 1.5, false); }
  const gCinta = new THREE.ExtrudeGeometry(cinta, { depth: 0.52, bevelEnabled: false, curveSegments: 8 });
  gCinta.rotateY(-Math.PI / 2); gCinta.translate(0.26, 0, 0);
  const tEsteira = tex.esteiraH().clone(); tEsteira.needsUpdate = true; tEsteira.repeat.set(1.1, 1.9);
  const mEsteira = new THREE.MeshStandardMaterial({ map: tEsteira, metalness: 0.65, roughness: 0.6 });
  const rodas = [];
  const gPneu = cil(0.3, 0.3, 0.16, 18), gCubo = cil(0.17, 0.17, 0.2, 12), gDente = cil(0.27, 0.27, 0.12, 12);
  for (const lado of [-1, 1]) {
    g.add(malha(gCinta, [acoEscuro, mEsteira], 1.24 * lado, 0.4, 0.03));
    for (let i = 0; i < 6; i++) {
      const r = new THREE.Group(); r.position.set(1.5 * lado, 0.33, -1.62 + i * 0.66);
      const pneu = malha(gPneu, borracha); pneu.rotation.z = Math.PI / 2;
      const cubo = malha(gCubo, camo); cubo.rotation.z = Math.PI / 2;
      r.add(pneu, cubo);
      for (let k = 0; k < 5; k++) { const p = malha(new THREE.SphereGeometry(0.022, 6, 5), aco, 0.105 * lado, Math.cos(k * 1.257) * 0.11, Math.sin(k * 1.257) * 0.11); r.add(p); }
      g.add(r); rodas.push(r);
    }
    for (const z of [-2.0, 2.02]) {                       // roda motriz (frente) e roda tensora (trás)
      const r = new THREE.Group(); r.position.set(1.5 * lado, 0.5, z);
      const d = malha(gDente, aco); d.rotation.z = Math.PI / 2; r.add(d);
      for (let k = 0; k < 8; k++) { const dente = malha(new THREE.BoxGeometry(0.1, 0.07, 0.05), aco, 0, Math.cos(k * 0.785) * 0.28, Math.sin(k * 0.785) * 0.28); dente.rotation.x = -k * 0.785; r.add(dente); }
      g.add(r); rodas.push(r);
    }
  }
  // detalhes do casco: faróis, grade do motor, escapamento, ganchos, caixas de ferramenta
  const mFarol = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });
  for (const lado of [-1, 1]) {
    g.add(girar(malha(cil(0.085, 0.085, 0.07, 12), aco, 0.72 * lado, 1.12, -1.78), Math.PI / 2 - 0.42));
    g.add(girar(malha(new THREE.CircleGeometry(0.07, 12), mFarol, 0.72 * lado, 1.136, -1.812), 0.42, Math.PI, 0));
    g.add(girar(malha(new THREE.TorusGeometry(0.07, 0.016, 6, 10), aco, 0.5 * lado, 0.72, -2.4), 0, Math.PI / 2, 0));
    g.add(malha(caixaRedonda(0.5, 0.2, 0.9, 0.03, 1), camo, 1.2 * lado, 1.2, 1.3));
    g.add(girar(malha(cil(0.07, 0.07, 0.5, 10), acoEscuro, 0.75 * lado, 1.2, 2.28), 0.25));
  }
  const mChapa = material('chapa', () => { const t = tex.chapa(); return new THREE.MeshStandardMaterial({ map: t, metalness: 0.7, roughness: 0.55 }); });
  g.add(malha(new THREE.BoxGeometry(1.5, 0.04, 0.9), mChapa, 0, 1.32, 1.5));
  for (let i = 0; i < 7; i++) g.add(malha(new THREE.BoxGeometry(1.46, 0.03, 0.04), aco, 0, 1.345, 1.12 + i * 0.125));

  // torre (gira com a mira)
  const torre = new THREE.Group(); torre.position.set(0, 1.3, 0.1); g.add(torre);
  const planta = new THREE.Shape();
  [[-0.5, 1.2], [0.5, 1.2], [0.98, 0.5], [1.02, -0.7], [0.62, -1.28], [-0.62, -1.28], [-1.02, -0.7], [-0.98, 0.5]].forEach(([x, y], i) => i ? planta.lineTo(x, y) : planta.moveTo(x, y));
  planta.closePath();
  const gTorre = new THREE.ExtrudeGeometry(planta, { depth: 0.46, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 3 });
  gTorre.rotateX(-Math.PI / 2);
  torre.add(malha(gTorre, camo, 0, 0.1, 0));
  // cúpula do comandante com a tampa aberta, metralhadora, antena, lançadores de fumaça e cesto
  torre.add(malha(cil(0.3, 0.33, 0.14, 16), camo, 0.38, 0.72, 0.42));
  const tampa = malha(cil(0.28, 0.28, 0.035, 16), camo, 0.38, 0.98, 0.72); tampa.rotation.x = 1.25; torre.add(tampa);
  torre.add(malha(cil(0.24, 0.26, 0.1, 14), camo, -0.42, 0.7, 0.32));
  torre.add(tubo(0.022, 0.022, 0.8, aco, -0.42, 0.9, -0.1, 8));
  torre.add(malha(new THREE.BoxGeometry(0.07, 0.1, 0.3), aco, -0.42, 0.88, 0.3));
  torre.add(malha(cil(0.008, 0.014, 1.7, 5), aco, -0.78, 1.5, 0.95));
  for (const lado of [-1, 1]) for (let i = 0; i < 3; i++) { const l = tubo(0.045, 0.045, 0.2, aco, (1.06 + i * 0.0) * lado, 0.42 + i * 0.11, -0.45 + i * 0.02, 8); l.rotation.set(Math.PI / 2 - 0.35, 0.5 * lado, 0); torre.add(l); }
  torre.add(malha(new THREE.BoxGeometry(1.3, 0.3, 0.4), acoEscuro, 0, 0.36, 1.48));
  for (const x of [-0.65, 0, 0.65]) torre.add(malha(new THREE.BoxGeometry(0.03, 0.34, 0.44), aco, x, 0.36, 1.48));
  // canhão: sobe e desce com a mira
  const cano = new THREE.Group(); cano.position.set(0, 0.36, -1.15); torre.add(cano);
  cano.add(malha(caixaRedonda(0.78, 0.46, 0.5, 0.1, 2), camo, 0, 0, -0.1));                 // escudo do canhão
  cano.add(tubo(0.105, 0.115, 1.1, camo, 0, 0, -0.85));
  cano.add(tubo(0.085, 0.098, 2.2, camo, 0, 0, -2.4));
  cano.add(tubo(0.135, 0.135, 0.5, camo, 0, 0, -1.75));                                      // extrator de fumaça
  for (const z of [-1.2, -2.3, -2.9]) cano.add(tubo(0.108, 0.108, 0.05, aco, 0, 0, z));
  cano.add(tubo(0.13, 0.12, 0.34, acoEscuro, 0, 0, -3.62));                                  // freio de boca
  cano.add(malha(new THREE.BoxGeometry(0.3, 0.07, 0.12), acoEscuro, 0, 0, -3.6));
  cano.add(girar(malha(cil(0.07, 0.07, 0.02, 12), new THREE.MeshBasicMaterial({ color: 0x050505 }), 0, 0, -3.795), Math.PI / 2));
  g.userData = { torre, cano, casco, rodas, esteira: tEsteira, boca: new THREE.Vector3(0, 0, -3.8) };
  return g;
}
