// Cameraman: Batalha na Floresta — laço principal, jogador, tanque, aliado, inimigos, chefe e telas.
import * as THREE from 'three';
import { BASE, FASES, MELHORIAS, VERSAO } from './config.js';
import * as salvar from './salvar.js';
import * as som from './som.js';
import { tocar } from './som.js';
import { entrada, montarControles, lerMovimento, soltarTudo, tocaTela } from './controles.js';
import { criarMundo } from './mundo.js';
import { criarCameraman, armarAliado, criarDrone, criarTVManRoxo, criarTanque, criarAK, criarMaosAK, criarPunhoFechado, criarPainelTanque, mat, texturaBola } from './modelos.js';

window.__cmIniciado = true;
const $ = id => document.getElementById(id);
const movel = tocaTela();
document.body.classList.toggle('computador', !movel);
$('versao').textContent = 'v' + VERSAO;

let dados = salvar.carregar();
som.configurar(dados.som);

// ---------------------------------------------------------------- renderização
const canvas = $('tela');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !movel, powerPreference: 'high-performance' });
let razaoPixel = movel ? Math.min(devicePixelRatio, 1.25) : Math.min(devicePixelRatio, 2);
renderer.setPixelRatio(razaoPixel);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.autoClear = false;

const qualidade = movel
  ? { passoArvore: 3.7, faixaArvore: 12, chaoSeg: [44, 100], maxChamas: 28, maxDrones: 4 }
  : { passoArvore: 3.1, faixaArvore: 15, chaoSeg: [64, 140], maxChamas: 44, maxDrones: 5 };

const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 150);
camera.rotation.order = 'YXZ';
const hemi = new THREE.HemisphereLight(0xe8f4ff, 0x3b4a2a, 1.6);
const sol = new THREE.DirectionalLight(0xfff0d0, 1.9); sol.position.set(30, 60, 20);
cena.add(hemi, sol);

// arma e mãos em primeira pessoa (cena separada, desenhada por cima)
const cenaVM = new THREE.Scene();
const camVM = new THREE.PerspectiveCamera(58, 1, 0.01, 10);
cenaVM.add(new THREE.HemisphereLight(0xeaf4ff, 0x404a3a, 1.7));
const solVM = new THREE.DirectionalLight(0xffffff, 1.4); solVM.position.set(1, 2, 1); cenaVM.add(solVM);
const armaVM = new THREE.Group(); cenaVM.add(armaVM);
const ak = criarAK(); ak.scale.setScalar(0.68); armaVM.add(ak);
const maos = criarMaosAK(); ak.add(maos.d, maos.e);          // mãos presas à arma: andam juntas, sem atravessá-la
const punho = criarPunhoFechado(-1); punho.visible = false; cenaVM.add(punho);   // mão esquerda do golpe
const luzLado = new THREE.DirectionalLight(0xcfe6ff, 0.7); luzLado.position.set(-2, 0.5, 0.5); cenaVM.add(luzLado);
const painel = criarPainelTanque(); painel.visible = false; cenaVM.add(painel);

function redimensionar() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = camVM.aspect = w / h;
  camera.updateProjectionMatrix(); camVM.updateProjectionMatrix();
  verificarOrientacao();
}
addEventListener('resize', redimensionar);
addEventListener('orientationchange', () => setTimeout(redimensionar, 200));

// ---------------------------------------------------------------- estado
let estado = 'carregando';   // menu | jogando | pausado | morto | vitoria | tela
let numFase = 1, fase = null, mundo = null, D = null;
const jog = {
  pos: new THREE.Vector3(), yaw: 0, pitch: 0, energia: 100, energiaMax: 100, vidas: 4, municao: 60, balas: 6,
  noTanque: false, protecao: 0, esperaTiro: 0, esperaGolpe: 0, esperaClique: 0, passo: 0, recuo: 0, golpeAnim: 0,
  cp: 0, chefeCp: false, tremor: 0, dano: 10, tirosDados: 0, giroTotal: 0, andado: 0,
};
let tanque = null, aliado = null, chefe = null;
let drones = [], fila = [], ondas = [], rastro = [], projeteis = [], drops = [], timers = [];
const mostradas = new Set();
let tutorial = null;

const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), dirTiro = new THREE.Vector3();

function melhoriasAtuais() {
  const c = salvar.contarMelhorias(dados);
  return {
    energiaMax: BASE.energiaJogador + c.energia * BASE.energiaPorMelhoria,
    dano: BASE.danoAK + c.dano * BASE.danoAKPorMelhoria,
    tanqueMax: BASE.resistenciaTanque + c.tanque * BASE.resistenciaPorMelhoria,
    c,
  };
}

function agendar(seg, fn) { timers.push({ t: seg, fn }); }

// ---------------------------------------------------------------- efeitos (pools pequenos)
const texBola = texturaBola();
const tracos = [];
for (let i = 0; i < 12; i++) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.9 }));
  l.frustumCulled = false; l.visible = false; tracos.push({ l, vida: 0 });
}
function traco(a, b, cor = 0xffe28a) {
  const t = tracos.find(x => x.vida <= 0) || tracos[0];
  const p = t.l.geometry.attributes.position;
  p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true;
  t.l.material.color.set(cor); t.l.material.opacity = 0.9; t.vida = 0.07; t.l.visible = true;
  if (!t.l.parent) cena.add(t.l);
}
const faiscas = [];
const mFaisca = new THREE.SpriteMaterial({ map: texBola, color: 0xffd27a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
for (let i = 0; i < (movel ? 36 : 60); i++) { const s = new THREE.Sprite(mFaisca); s.visible = false; faiscas.push({ s, vida: 0, v: new THREE.Vector3() }); }
function soltarFaiscas(p, n, cor = 0xffd27a, forca = 4, tam = 0.25) {
  for (let i = 0; i < n; i++) {
    const f = faiscas.find(x => x.vida <= 0); if (!f) return;
    if (!f.s.parent) cena.add(f.s);
    f.s.material = cor === 0xffd27a ? mFaisca : corFaisca(cor);
    f.s.position.copy(p); f.s.visible = true; f.vida = 0.35 + Math.random() * 0.3; f.tam = tam;
    f.v.set((Math.random() - 0.5) * forca, Math.random() * forca, (Math.random() - 0.5) * forca);
  }
}
const cacheFaisca = new Map();
function corFaisca(cor) {
  if (!cacheFaisca.has(cor)) cacheFaisca.set(cor, new THREE.SpriteMaterial({ map: texBola, color: cor, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  return cacheFaisca.get(cor);
}
const explosoes = [];
const gExp = new THREE.SphereGeometry(1, 12, 8);
function explosao(p, raio) {
  const m = new THREE.Mesh(gExp, new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.copy(p); cena.add(m);
  explosoes.push({ m, t: 0, raio });
  soltarFaiscas(p, 10, 0xffb050, 9, 0.5);
  tocar.explosao();
}

// ---------------------------------------------------------------- montar a fase
function limparCena() {
  for (const o of [...cena.children]) {
    if (o === hemi || o === sol) continue;
    cena.remove(o);
    if (tracos.some(t => t.l === o) || faiscas.some(f => f.s === o)) continue;
    o.traverse(n => { if (n.isMesh || n.isInstancedMesh) n.geometry?.dispose?.(); });
  }
  for (const t of tracos) t.vida = 0;
  for (const f of faiscas) { f.vida = 0; f.s.visible = false; }
  explosoes.length = 0;
}

function montarFase(n) {
  numFase = n; fase = FASES[n - 1];
  limparCena();
  cena.background = new THREE.Color(fase.cenario.ceu);
  cena.fog = new THREE.Fog(fase.cenario.nevoa, 24, 95);
  mundo = criarMundo(cena, fase, qualidade);
  D = mundo.desenho;
  mundo.aoAcertarArvore = a => { if (a.bloqueia) dica('Uma bola de fogo acertou uma árvore lá na frente!', 3.5, 'fogo'); };
  mundo.aoCairArvore = a => {
    if (a.bloqueia) dica(`A árvore caiu e fechou o caminho da ${a.ramo === 'esquerdo' ? 'esquerda' : 'direita'}. Vá pelo outro lado!`, 6, 'caiu');
  };

  const m = melhoriasAtuais();
  // tanque
  const tg = criarTanque(); cena.add(tg);
  tanque = { g: tg, pos: tg.position, rumo: D.tanque.rumo, torre: 0, cano: 0, vel: 0, resist: m.tanqueMax, max: m.tanqueMax, desativado: false, espera: 0, fumaca: 0 };
  tanque.pos.set(D.tanque.x, 0, D.tanque.z); tg.rotation.y = tanque.rumo;

  // aliado com escopeta
  const ag = criarCameraman(0xffc04a, 0x2d3b52);
  armarAliado(ag, 0x2d3b52);      // braços dobrados segurando a escopeta com as duas mãos
  cena.add(ag);
  aliado = { g: ag, pos: ag.position, yaw: 0, espera: 1, idx: 0, anim: 0, clarao: 0 };

  // chefe
  const cg = criarTVManRoxo(); cena.add(cg);
  const estrelas = new THREE.Group();
  for (let i = 0; i < 3; i++) { const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), mat(0xffe14a, { brilho: true })); e.position.set(Math.cos(i * 2.1) * 0.9, 0, Math.sin(i * 2.1) * 0.9); estrelas.add(e); }
  estrelas.position.y = 4.1; estrelas.visible = false; cg.add(estrelas);
  const anelAviso = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.08, 6, 28), new THREE.MeshBasicMaterial({ color: 0xff4040, transparent: true, opacity: 0.8 }));
  anelAviso.rotation.x = Math.PI / 2; anelAviso.position.y = 0.2; anelAviso.visible = false; cg.add(anelAviso);
  chefe = {
    tipo: 'chefe', g: cg, pos: cg.position, max: fase.chefeDados.energia, energia: fase.chefeDados.energia,
    estado: 'aguardando', t: 0, ativo: false, fase2: false, investidas: 0, ang: 0, dir: new THREE.Vector3(), acertou: false,
    flash: 0, estrelas, anelAviso, nome: fase.chefe,
  };
  chefe.pos.set(D.arena.x, 16, D.arena.z - 10); cg.visible = false;

  ondas = D.ondas.map(o => ({ ...o, feita: false }));
  drones = []; fila = []; projeteis = []; drops = []; timers = [];
  jog.vidas = BASE.vidasPorFase;
  jog.municao = BASE.municaoInicialAK; jog.balas = BASE.balasCanhaoIniciais;
  jog.cp = 0; jog.chefeCp = false;
  jog.energiaMax = m.energiaMax; jog.dano = m.dano;
  mostradas.clear();
  tutorial = fase.tutorial ? { passo: 0, t: 0 } : null;
  colocarNoCheckpoint();
  atualizarMarcos();
  $('chefe').classList.add('oculto');
  $('hudFase').textContent = 'FASE ' + n;
  esconderDica();
}

function colocarNoCheckpoint() {
  const cp = jog.chefeCp ? D.entradaArena : D.checkpoints[jog.cp];
  jog.pos.set(cp.x, 0, cp.z);
  // olha para o próximo ponto do caminho
  const prox = jog.chefeCp ? D.arena : (D.checkpoints[jog.cp + 1] || D.entradaArena);
  jog.yaw = Math.atan2(-(prox.x - cp.x), -(prox.z - cp.z)); jog.pitch = 0;
  jog.energia = jog.energiaMax;
  jog.municao = Math.max(jog.municao, BASE.municaoMinimaAoReaparecer);
  jog.balas = Math.max(jog.balas, BASE.balasMinimasAoReaparecer);
  jog.noTanque = false; jog.protecao = BASE.protecaoAoReaparecer; jog.esperaTiro = 0.3;
  // tanque volta consertado ao lado do checkpoint
  tanque.resist = tanque.max; tanque.desativado = false; tanque.vel = 0; tanque.torre = 0; tanque.cano = 0;
  if (jog.cp === 0 && !jog.chefeCp && tanque.pos.distanceTo(tmpV.set(D.tanque.x, 0, D.tanque.z)) < 0.1) {
    // começo da fase: tanque fica estacionado na clareira
  } else {
    const fx = -Math.sin(jog.yaw), fz = -Math.cos(jog.yaw);
    const opcoes = [[fz * 5, -fx * 5], [-fz * 5, fx * 5], [fx * 7, fz * 7], [-fx * 6, -fz * 6]];
    let ok = false;
    for (const [ox, oz] of opcoes) {
      const x = cp.x + ox, z = cp.z + oz;
      if (mundo.distCaminho(x, z) < -2.4) { tanque.pos.set(x, 0, z); ok = true; break; }
    }
    if (!ok) tanque.pos.set(cp.x + fx * 6, 0, cp.z + fz * 6);
    mundo.limitar(tanque.pos, 2.1);
    tanque.rumo = jog.yaw;
  }
  tanque.g.userData.torre.visible = true;
  // aliado aparece logo atrás
  aliado.pos.set(jog.pos.x + Math.sin(jog.yaw) * 3 + 1, 0, jog.pos.z + Math.cos(jog.yaw) * 3);
  mundo.limitar(aliado.pos, 0.4);
  rastro = [{ x: aliado.pos.x, z: aliado.pos.z }, { x: jog.pos.x, z: jog.pos.z }]; aliado.idx = 1;
  // inimigos pequenos somem; o chefe mantém a energia que tinha
  for (const d of drones) cena.remove(d.g);
  drones = []; fila = [];
  for (const p of projeteis) cena.remove(p.m); projeteis = [];
  if (chefe.ativo && chefe.estado !== 'derrotado') {
    chefe.estado = 'rondando'; chefe.t = 3.5;
    chefe.pos.set(D.arena.x, 0.5, D.arena.z - 10);
  }
}

// ---------------------------------------------------------------- telas
const telas = ['telaInicio', 'telaFases', 'telaSom', 'telaPausa', 'telaMelhoria', 'telaProxima', 'telaCarregando'];
function mostrarTela(id) {
  for (const t of telas) $(t).classList.toggle('oculto', t !== id);
  const jogando = id === null;
  $('hud').classList.toggle('oculto', !jogando);
  $('controles').classList.toggle('oculto', !jogando);
  document.body.classList.toggle('jogando', jogando);
}
let telaAntesDoSom = 'telaInicio';

function irParaMenu() {
  estado = 'menu'; entrada.ativo = false; soltarTudo();
  if (document.pointerLockElement) document.exitPointerLock();
  som.ambienteDesligar();
  if (numFase !== 1 || !mundo) montarFase(1);
  $('btContinuar').disabled = !dados.jaJogou;
  $('dicaInicio').textContent = movel ? 'Jogue com o aparelho deitado.' : 'No computador: W A S D anda, mouse mira, clique atira, F golpe, E tanque, P pausa.';
  mostrarTela('telaInicio');
}

function abrirFases() {
  const lista = $('listaFases'); lista.innerHTML = '';
  for (const f of FASES) {
    const b = document.createElement('button');
    const liberada = f.numero <= dados.desbloqueada;
    let st, cls;
    if (!f.implementada) { st = 'Em construção'; cls = 'breve'; }
    else if (!liberada) { st = 'Bloqueada'; cls = 'bloq'; }
    else { st = dados.melhorias[f.numero] ? 'Vencida ✔' : 'Pronta'; cls = 'pronta'; }
    b.className = cls;
    b.innerHTML = `<span class="n">${f.numero}</span><span>${f.chefe}</span><span class="st">${st}</span>`;
    b.onclick = () => {
      tocar.clique();
      if (!f.implementada) { avisoTela(`A fase ${f.numero} ainda está em construção.`); return; }
      if (!liberada) { avisoTela('Vença a fase anterior para liberar esta.'); return; }
      comecarFase(f.numero);
    };
    lista.appendChild(b);
  }
  const c = salvar.contarMelhorias(dados);
  $('melhoriasAtuais').textContent = `Melhorias: ❤️ energia ×${c.energia} · 💥 AK-47 ×${c.dano} · 🛡️ tanque ×${c.tanque}`;
  $('btNova').textContent = 'Nova partida';
  mostrarTela('telaFases');
}
function avisoTela(txt) { $('melhoriasAtuais').textContent = txt; }

function comecarFase(n) {
  som.iniciar(); som.ambienteLigar();
  telaCheia();
  if (!dados.jaJogou) { dados.jaJogou = true; salvar.gravar(dados); }
  montarFase(n);
  mostrarTela(null);
  estado = 'jogando'; entrada.ativo = true; soltarTudo();
  $('controles').classList.remove('joyUsado');
  verificarOrientacao();
  if (!movel) dica('Clique na tela para mirar com o mouse.', 4, 'mouse');
}

function pausar() {
  if (estado !== 'jogando' && estado !== 'morto') return;
  estado = 'pausado'; entrada.ativo = false; soltarTudo();
  if (document.pointerLockElement) document.exitPointerLock();
  atualizarBotoesSom();
  mostrarTela('telaPausa');
  som.suspender();
}
function retomar() {
  if (orientacaoRetrato()) return;
  mostrarTela(null); estado = 'jogando'; entrada.ativo = true; soltarTudo(); som.retomar();
}

function telaCheia() {
  if (!movel) return;
  const el = document.documentElement;
  try {
    const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : null;
    if (p && p.then) p.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  } catch (e) {}
}

function orientacaoRetrato() { return movel && innerHeight > innerWidth; }
function verificarOrientacao() {
  const retrato = orientacaoRetrato();
  $('telaGirar').classList.toggle('oculto', !retrato);
  if (retrato && (estado === 'jogando' || estado === 'morto')) pausar();
}

function atualizarBotoesSom() {
  const t = dados.som.ligado ? 'Som: ligado' : 'Som: desligado';
  $('btSomLiga').textContent = t; $('btSomPausa').textContent = t;
  $('volSom').value = Math.round(dados.som.volume * 100);
}
function trocarSom() {
  dados.som.ligado = !dados.som.ligado; som.configurar(dados.som); salvar.gravar(dados); atualizarBotoesSom();
}

$('btJogar').onclick = () => { tocar.clique(); som.iniciar(); if (!dados.jaJogou) comecarFase(1); else abrirFases(); };
$('btContinuar').onclick = () => {
  som.iniciar(); tocar.clique();
  let n = Math.min(dados.desbloqueada, 10);
  while (n > 1 && !FASES[n - 1].implementada) n--;
  comecarFase(n);
};
$('btSom').onclick = () => { som.iniciar(); telaAntesDoSom = 'telaInicio'; atualizarBotoesSom(); mostrarTela('telaSom'); };
$('btSomLiga').onclick = () => { som.iniciar(); trocarSom(); tocar.clique(); };
$('volSom').oninput = e => { dados.som.volume = e.target.value / 100; som.configurar(dados.som); };
$('volSom').onchange = () => { salvar.gravar(dados); tocar.clique(); };
$('btVoltarSom').onclick = () => mostrarTela(telaAntesDoSom);
$('btVoltarFases').onclick = () => irParaMenu();
$('btNova').onclick = () => {
  const b = $('btNova');
  if (b.textContent !== 'Toque de novo para apagar tudo') { b.textContent = 'Toque de novo para apagar tudo'; return; }
  dados = salvar.novaPartida(dados);
  abrirFases(); avisoTela('Progresso apagado. Nova partida começando da fase 1.');
};
$('btRetomar').onclick = () => { tocar.clique(); retomar(); };
$('btReiniciar').onclick = () => { tocar.clique(); comecarFase(numFase); };
$('btSomPausa').onclick = () => { trocarSom(); };
$('btMenu').onclick = () => { tocar.clique(); irParaMenu(); };
$('btProxMenu').onclick = () => { tocar.clique(); irParaMenu(); };

document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });
document.addEventListener('pointerlockchange', () => {
  if (!movel && !document.pointerLockElement && estado === 'jogando') pausar();
});

// ---------------------------------------------------------------- dicas e avisos
let dicaT = 0;
function dica(txt, dur = 4, chave = null) {
  if (chave) { if (mostradas.has(chave)) return; mostradas.add(chave); }
  const el = $('dica'); el.textContent = txt; el.classList.remove('oculto'); dicaT = dur;
}
function esconderDica() { $('dica').classList.add('oculto'); dicaT = 0; }
let avisoT = 0;
function aviso(txt, dur = 1.5, pequeno = false) {
  const el = $('aviso'); el.textContent = txt; el.classList.toggle('pequeno', pequeno); el.classList.remove('oculto'); avisoT = dur;
}

const T = movel ? {
  andar: 'Encoste o dedo no lado ESQUERDO e arraste para andar.',
  olhar: 'Arraste o dedo no lado DIREITO da tela para olhar e mirar.',
  atirar: 'Segure o botão vermelho ATIRAR. Dá para andar e mirar ao mesmo tempo!',
  entrar: 'Este é o tanque! Toque em ENTRAR para pilotar.',
  noTanque: 'Joystick dirige · arrastar à direita gira o canhão · ATIRAR dispara · SAIR para descer.',
  golpe: 'Robô bem perto? O botão GOLPE bate de perto e não gasta munição.',
} : {
  andar: 'Use W A S D (ou as setas) para andar.',
  olhar: 'Clique na tela e mexa o mouse para olhar e mirar.',
  atirar: 'Segure o botão esquerdo do mouse (ou Espaço) para atirar.',
  entrar: 'Este é o tanque! Aperte E para entrar.',
  noTanque: 'W A S D dirige · mouse gira o canhão · clique dispara · E para sair.',
  golpe: 'Robô bem perto? Aperte F (ou botão direito) para dar um golpe.',
};

function atualizarTutorial(dt) {
  if (!tutorial) return;
  const tu = tutorial;
  if (tu.passo === 0) { dica(T.andar, 99); tu.passo = 1; }
  else if (tu.passo === 1 && jog.andado > 4) { dica(T.olhar, 99); tu.passo = 2; }
  else if (tu.passo === 2 && jog.giroTotal > 0.9) { dica(T.atirar, 99); tu.passo = 3; }
  else if (tu.passo === 3 && jog.tirosDados >= 6) { dica('Munição acaba! Caixas amarelas dão balas da AK. Caixas laranja são do canhão do tanque.', 6); tu.passo = 4; }
}

// ---------------------------------------------------------------- combate do jogador
function alvosAtivos() {
  const l = [];
  for (const d of drones) if (d.ativo) l.push(d);
  if (chefe.ativo && chefe.estado !== 'derrotado' && chefe.estado !== 'entrada') l.push(chefe);
  return l;
}
const esferasChefe = [{ c: new THREE.Vector3(), r: 0.85 }, { c: new THREE.Vector3(), r: 0.9 }];
function esferasDe(a) {
  if (a.tipo === 'drone') return [{ c: a.pos, r: 0.55 }];
  esferasChefe[0].c.set(a.pos.x, a.pos.y + 1.75, a.pos.z);
  esferasChefe[1].c.set(a.pos.x, a.pos.y + 2.95, a.pos.z);
  return esferasChefe;
}
function raio(o, d, alcance) {
  let melhor = null, mt = alcance;
  const ajuda = entrada.usouToque ? 1.4 : 1.1;
  for (const a of alvosAtivos()) {
    for (const e of esferasDe(a)) {
      tmpV.subVectors(e.c, o);
      const t = tmpV.dot(d);
      if (t < 0 || t > mt) continue;
      const d2 = tmpV.lengthSq() - t * t, r = e.r * ajuda;
      if (d2 < r * r) { mt = t; melhor = a; }
    }
  }
  return melhor ? { alvo: melhor, t: mt } : null;
}
function direcaoOlhar(out, yaw, pitch) {
  return out.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
}

function atirarAK() {
  jog.municao--; jog.tirosDados++;
  jog.esperaTiro = BASE.cadenciaAK; jog.recuo = 1;
  tocar.ak();
  direcaoOlhar(dirTiro, jog.yaw + (Math.random() - 0.5) * 0.02, jog.pitch + (Math.random() - 0.5) * 0.02);
  const o = camera.position;
  const h = raio(o, dirTiro, 80);
  const boca = tmpV2.copy(o).addScaledVector(dirTiro, 0.7);
  boca.x += Math.cos(jog.yaw) * 0.15; boca.z -= Math.sin(jog.yaw) * 0.15; boca.y -= 0.12;
  const fim = new THREE.Vector3().copy(o).addScaledVector(dirTiro, h ? h.t : 60);
  traco(boca, fim);
  if (h) { causarDano(h.alvo, jog.dano, fim, 'jogador'); marcarAcerto(); soltarFaiscas(fim, 3); }
}

let acertoT = 0;
function marcarAcerto() { acertoT = 0.12; $('mira').classList.add('acerto'); tocar.acerto(); }

function golpe() {
  if (jog.esperaGolpe > 0 || jog.noTanque) return;
  jog.esperaGolpe = BASE.intervaloGolpe; jog.golpeAnim = 0.3;
  tocar.golpe();
  const fx = -Math.sin(jog.yaw), fz = -Math.cos(jog.yaw);
  for (const a of alvosAtivos()) {
    const dx = a.pos.x - jog.pos.x, dz = a.pos.z - jog.pos.z, d = Math.hypot(dx, dz);
    const alcance = BASE.alcanceGolpe + (a.tipo === 'chefe' ? 1.4 : 0.5);
    if (d < alcance && (dx * fx + dz * fz) / (d || 1) > 0.25) {
      causarDano(a, BASE.danoGolpe, tmpV.set(a.pos.x, a.pos.y + (a.tipo === 'chefe' ? 1.7 : 0), a.pos.z), 'golpe');
      if (a.tipo === 'drone') { a.vel.set(dx / d * 9, 3, dz / d * 9); a.estado = 'recuando'; a.t = 0.9; }
      marcarAcerto(); soltarFaiscas(tmpV, 6, 0x9fe8ff, 5);
    }
  }
}

function causarDano(a, v, ponto, fonte) {
  if (a.tipo === 'drone') {
    a.energia -= v; a.flash = 0.1;
    if (a.energia <= 0) destruirDrone(a, true);
  } else danoChefe(v, fonte);
}

// ---------------------------------------------------------------- tanque
function pertoDoTanque() { return !tanque.desativado && Math.hypot(jog.pos.x - tanque.pos.x, jog.pos.z - tanque.pos.z) < 4.3; }
function entrarTanque() {
  jog.noTanque = true; tocar.entrar();
  tanque.torre = jog.yaw - tanque.rumo; tanque.cano = THREE.MathUtils.clamp(jog.pitch, -0.12, 0.32);
  tanque.g.userData.torre.visible = false;
  document.body.classList.add('noTanque');
  dica(T.noTanque, 6, 'noTanque');
}
function sairTanque(forcado = false) {
  jog.noTanque = false; tocar.entrar();
  tanque.g.userData.torre.visible = true;
  document.body.classList.remove('noTanque');
  jog.yaw = tanque.rumo + tanque.torre; jog.pitch = 0;
  // desce do lado esquerdo; se não couber, do direito ou atrás
  const r = tanque.rumo, lx = -Math.cos(r), lz = Math.sin(r);
  for (const [ox, oz] of [[lx * 3.4, lz * 3.4], [-lx * 3.4, -lz * 3.4], [Math.sin(r) * 4, Math.cos(r) * 4], [-Math.sin(r) * 4, -Math.cos(r) * 4]]) {
    const x = tanque.pos.x + ox, z = tanque.pos.z + oz;
    if (mundo.distCaminho(x, z) < -0.6) { jog.pos.set(x, 0, z); break; }
  }
  mundo.limitar(jog.pos, 0.45);
  tanque.vel = 0;
  if (forcado) dica('O tanque quebrou! Continue a pé com a AK-47.', 4);
}
function danoTanque(v) {
  if (tanque.desativado) return;
  tanque.resist -= v; flashDano(0.5);
  if (tanque.resist <= 0) {
    tanque.resist = 0; tanque.desativado = true;
    explosao(tmpV.set(tanque.pos.x, 1.6, tanque.pos.z), 2);
    if (jog.noTanque) sairTanque(true);
  }
}
function atirarCanhao() {
  jog.balas--; tanque.espera = BASE.intervaloCanhao; jog.recuo = 1.6; jog.tremor = 0.25;
  tocar.canhao();
  direcaoOlhar(dirTiro, jog.yaw, jog.pitch + 0.02);
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mat(0xffd27a, { brilho: true }));
  m.position.copy(camera.position).addScaledVector(dirTiro, 3.6); m.position.y -= 0.3;
  cena.add(m);
  projeteis.push({ m, v: dirTiro.clone().multiplyScalar(58), vida: 2.5 });
  soltarFaiscas(m.position, 6, 0xffc070, 3, 0.6);
}
function atualizarProjeteis(dt) {
  for (let i = projeteis.length - 1; i >= 0; i--) {
    const p = projeteis[i];
    p.v.y -= 7 * dt; p.m.position.addScaledVector(p.v, dt); p.vida -= dt;
    let bate = p.vida <= 0 || p.m.position.y <= 0.15 || mundo.distCaminho(p.m.position.x, p.m.position.z) > 3;
    if (!bate) for (const a of alvosAtivos()) {
      for (const e of esferasDe(a)) if (e.c.distanceTo(p.m.position) < e.r + 0.9) { bate = true; break; }
      if (bate) break;
    }
    if (bate) {
      const c = p.m.position;
      explosao(c, BASE.raioExplosaoCanhao);
      for (const a of alvosAtivos()) {
        const d = Math.min(...esferasDe(a).map(e => e.c.distanceTo(c)));
        if (d < BASE.raioExplosaoCanhao) causarDano(a, BASE.danoCanhao * (d < 1.6 ? 1 : 0.6), c, 'canhao');
      }
      cena.remove(p.m); p.m.geometry.dispose(); projeteis.splice(i, 1);
    }
  }
}

// ---------------------------------------------------------------- inimigos pequenos
function criarInimigo(x, z) {
  const g = criarDrone();
  const telaMat = new THREE.MeshBasicMaterial({ color: 0x3cff9a });
  g.userData.tela.material = telaMat;
  g.position.set(x, 5 + Math.random() * 2, z);
  cena.add(g);
  const ini = fase.inimigos;
  drones.push({ tipo: 'drone', g, pos: g.position, energia: ini.energia, estado: 'vindo', t: 0, vel: new THREE.Vector3(), flash: 0, ativo: true, golpeFeito: false, ang: Math.random() * 6.28, telaMat, bob: Math.random() * 6 });
  tocar.robo();
}
function destruirDrone(d, comPremio) {
  if (!d.ativo) return;
  d.ativo = false;
  explosao(tmpV.copy(d.pos), 1.2);
  soltarFaiscas(d.pos, 8, 0x3cff9a, 6);
  cena.remove(d.g);
  if (comPremio && Math.random() < 0.55) criarDrop(d.pos.x, d.pos.z);
}
function criarDrop(x, z) {
  const p = { x, z }; mundo.limitar(p, 0.5);
  const g = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 0.3), mat(0xffd23f, { emissivo: 0x553d00 }));
  g.position.set(p.x, 0.4, p.z); cena.add(g);
  drops.push({ g, vida: 25 });
}
function atualizarDrones(dt) {
  const ini = fase.inimigos;
  const max = Math.min(ini.maxSimultaneos, qualidade.maxDrones);
  // ondas disparadas pelo caminho
  for (const o of ondas) if (!o.feita && jog.pos.z < o.gatilhoZ) {
    o.feita = true;
    for (let i = 0; i < o.n; i++) fila.push({ x: o.x + (Math.random() - 0.5) * 8, z: o.z + (Math.random() - 0.5) * 6 });
    dica('Robôs voadores! Mire e atire neles.', 3.5, 'drones');
  }
  let vivos = drones.filter(d => d.ativo).length;
  while (fila.length && vivos < max) { const f = fila.shift(); criarInimigo(f.x, f.z); vivos++; }
  if (vivos === 0 && drones.length > 20) drones = [];

  const alvo = tmpV2;
  if (jog.noTanque) alvo.set(tanque.pos.x, 2.4, tanque.pos.z); else alvo.set(jog.pos.x, 1.45, jog.pos.z);
  for (const d of drones) {
    if (!d.ativo) continue;
    d.t -= dt; d.bob += dt * 3;
    const dx = alvo.x - d.pos.x, dz = alvo.z - d.pos.z, dist = Math.hypot(dx, dz) || 0.001;
    const v = ini.velocidade;
    const raioAtaque = jog.noTanque ? 3.4 : 2.3;
    const u = d.g.userData;
    if (d.estado === 'vindo') {
      d.ang += dt * 0.6;
      const px = alvo.x + Math.cos(d.ang) * (raioAtaque - 0.5), pz = alvo.z + Math.sin(d.ang) * (raioAtaque - 0.5);
      const ex = px - d.pos.x, ez = pz - d.pos.z, ed = Math.hypot(ex, ez) || 1;
      d.vel.x += ((ex / ed) * v - d.vel.x) * Math.min(1, dt * 2.5);
      d.vel.z += ((ez / ed) * v - d.vel.z) * Math.min(1, dt * 2.5);
      d.vel.y += ((alvo.y + 0.3 - d.pos.y) * 1.5 - d.vel.y) * Math.min(1, dt * 3);
      u.braçoE.rotation.x = u.braçoD.rotation.x = 0;
      d.telaMat.color.set(0x3cff9a);
      if (dist < raioAtaque + 0.3) { d.estado = 'preparando'; d.t = 0.55; tocar.lamina(); }
    } else if (d.estado === 'preparando') {
      d.vel.multiplyScalar(Math.max(0, 1 - dt * 6));
      u.braçoE.rotation.x = u.braçoD.rotation.x = -1.4 * (1 - d.t / 0.55);
      d.telaMat.color.set(Math.sin(d.t * 40) > 0 ? 0xff4040 : 0xffa040);
      if (d.t <= 0) { d.estado = 'golpe'; d.t = 0.2; d.golpeFeito = false; d.vel.set(dx / dist * v * 2.4, 0, dz / dist * v * 2.4); }
    } else if (d.estado === 'golpe') {
      u.braçoE.rotation.x = u.braçoD.rotation.x = 0.9;
      if (!d.golpeFeito && dist < raioAtaque + 0.5) {
        d.golpeFeito = true;
        if (jog.noTanque) danoTanque(ini.dano * 0.8); else danoJogador(ini.dano);
        soltarFaiscas(d.pos, 4, 0x9fe8ff, 3);
      }
      if (d.t <= 0) { d.estado = 'recuando'; d.t = 1.1; d.vel.set(-dx / dist * v, 1.2, -dz / dist * v); }
    } else if (d.estado === 'recuando') {
      d.vel.y -= dt * 1.5;
      u.braçoE.rotation.x = u.braçoD.rotation.x = 0;
      if (d.t <= 0) { d.estado = 'vindo'; if (Math.random() < 0.3) tocar.robo(); }
    }
    // separação entre eles (não se embolam)
    for (const o of drones) {
      if (o === d || !o.ativo) continue;
      const sx = d.pos.x - o.pos.x, sz = d.pos.z - o.pos.z, sd = Math.hypot(sx, sz);
      if (sd < 1.5 && sd > 0.001) { d.vel.x += sx / sd * dt * 6; d.vel.z += sz / sd * dt * 6; }
    }
    d.pos.addScaledVector(d.vel, dt);
    d.pos.y = THREE.MathUtils.clamp(d.pos.y, 0.9, 7) + Math.sin(d.bob) * 0.004;
    d.g.rotation.y = Math.atan2(-dx, -dz);
    d.g.rotation.z = -d.vel.x * 0.03;
    u.anel.rotation.z += dt * 8;
    if (d.flash > 0) { d.flash -= dt; d.telaMat.color.set(0xffffff); }
  }
}

// ---------------------------------------------------------------- chefe
function atualizarChefe(dt) {
  const c = chefe, A = D.arena, cd = fase.chefeDados;
  if (c.estado === 'derrotado') {
    c.t -= dt;
    c.g.rotation.y += dt * 6; c.pos.y = Math.max(0, c.pos.y - dt * 1.2);
    if (Math.random() < dt * 14) soltarFaiscas(tmpV.set(c.pos.x + (Math.random() - 0.5) * 2, c.pos.y + 1 + Math.random() * 3, c.pos.z + (Math.random() - 0.5) * 2), 5, 0xd9a3ff, 6, 0.4);
    if (c.t <= 0 && c.g.visible) { explosao(tmpV.set(c.pos.x, 1.8, c.pos.z), 4); c.g.visible = false; vitoria(); }
    return;
  }
  const naArena = Math.hypot(jog.pos.x - A.x, jog.pos.z - A.z) < A.r - 3;
  if (c.estado === 'aguardando') {
    if (!naArena) return;
    c.ativo = true; c.estado = 'entrada'; c.t = 2.4; c.g.visible = true;
    jog.chefeCp = true; atualizarMarcos();
    $('chefe').classList.remove('oculto'); $('nomeChefe').textContent = c.nome.toUpperCase();
    aviso(c.nome + '!', 2.2);
    dica('Quando a tela dele ficar VERMELHA ele vai avançar: corra para o lado! Depois ele fica tonto.', 7, 'chefe');
    tocar.aviso();
    // drones restantes do caminho somem para a luta ficar justa
    for (const d of drones) if (d.ativo) destruirDrone(d, false);
    fila = [];
  }
  const ux = c.g.userData;
  const alvoX = jog.noTanque ? tanque.pos.x : jog.pos.x, alvoZ = jog.noTanque ? tanque.pos.z : jog.pos.z;
  const dx = alvoX - c.pos.x, dz = alvoZ - c.pos.z, dist = Math.hypot(dx, dz) || 0.001;
  c.t -= dt;
  const corTela = ux.telaMat.color;
  if (ux.chiado) ux.chiado.offset.set(Math.random(), Math.random());   // chiado da TV
  c.estrelas.visible = c.estado === 'tonto';
  c.anelAviso.visible = c.estado === 'aviso';
  let olhar = true;

  if (c.estado === 'entrada') {
    c.pos.y += (0.5 - c.pos.y) * Math.min(1, dt * 2);
    corTela.set(0xb45cff);
    if (c.t <= 0) { c.estado = 'rondando'; c.t = 2.5; }
  } else if (!naArena && jog.pos.distanceTo(tmpV.set(A.x, 0, A.z)) > A.r + 1) {
    // jogador saiu da arena: o chefe espera no meio
    c.pos.x += (A.x - c.pos.x) * dt; c.pos.z += (A.z - c.pos.z) * dt;
    if (c.estado !== 'rondando') { c.estado = 'rondando'; c.t = 2; }
    c.t = Math.max(c.t, 1);
  } else if (c.estado === 'rondando') {
    corTela.set(0xb45cff);
    c.ang += dt * (c.fase2 ? 0.7 : 0.5);
    const r = 10;
    const px = alvoX + Math.cos(c.ang) * r, pz = alvoZ + Math.sin(c.ang) * r;
    const ex = px - c.pos.x, ez = pz - c.pos.z, ed = Math.hypot(ex, ez) || 1;
    const vel = Math.min(5.5, ed * 1.5);
    c.pos.x += ex / ed * vel * dt; c.pos.z += ez / ed * vel * dt;
    c.pos.y = 0.5 + Math.sin(performance.now() * 0.003) * 0.25;
    ux.braçoE.rotation.x = ux.braçoD.rotation.x = Math.sin(performance.now() * 0.004) * 0.2;
    if (c.t <= 0) { c.estado = 'aviso'; c.t = c.fase2 ? 0.8 : 1.05; tocar.aviso(); }
  } else if (c.estado === 'aviso') {
    corTela.set(Math.sin(c.t * 30) > 0 ? 0xff2a2a : 0xff8a2a);
    ux.braçoE.rotation.x = ux.braçoD.rotation.x = -1.6;
    c.anelAviso.scale.setScalar(1 + (1 - c.t) * 0.5);
    c.pos.x += (Math.random() - 0.5) * 0.05;
    if (c.t <= 0) {
      c.dir.set(dx / dist, 0, dz / dist);
      const vel = cd.velocidadeInvestida * (c.fase2 ? 1.15 : 1);
      c.vel = vel; c.estado = 'investida'; c.t = (dist + 6) / vel; c.acertou = false;
      tocar.investida();
    }
  } else if (c.estado === 'investida') {
    olhar = false;
    corTela.set(0xff2a2a);
    ux.braçoE.rotation.x = ux.braçoD.rotation.x = 0.8;
    c.pos.addScaledVector(c.dir, c.vel * dt);
    if (!c.acertou && dist < (jog.noTanque ? 3.1 : 1.9)) {
      c.acertou = true;
      if (jog.noTanque) danoTanque(cd.dano * 1.3); else danoJogador(cd.dano);
    }
    if (c.t <= 0) {
      c.investidas++;
      if (c.fase2 && c.investidas % 2 === 1) { c.estado = 'aviso'; c.t = 0.65; tocar.aviso(); }
      else { c.estado = 'tonto'; c.t = 1.9; dica('Ele ficou TONTO! Agora é a hora de atirar!', 3, 'tonto'); }
    }
  } else if (c.estado === 'tonto') {
    corTela.setHSL((performance.now() * 0.001) % 1, 0.8, 0.6);
    c.estrelas.rotation.y += dt * 5;
    ux.cabeca.rotation.z = Math.sin(performance.now() * 0.01) * 0.25;
    c.pos.y = 0.2;
    if (c.t <= 0) { ux.cabeca.rotation.z = 0; c.estado = 'rondando'; c.t = c.fase2 ? 2.2 : 3.2; }
  }
  // fica dentro da arena
  const ax = c.pos.x - A.x, az = c.pos.z - A.z, ad = Math.hypot(ax, az);
  if (ad > A.r - 2) { c.pos.x = A.x + ax / ad * (A.r - 2); c.pos.z = A.z + az / ad * (A.r - 2); }
  if (olhar) c.g.rotation.y = Math.atan2(-dx, -dz);
  else c.g.rotation.y = Math.atan2(-c.dir.x, -c.dir.z);
  if (c.flash > 0) { c.flash -= dt; corTela.set(0xffffff); }
  $('barraChefe').firstElementChild.style.width = (Math.max(0, c.energia) / c.max * 100) + '%';
}
function danoChefe(v, fonte) {
  const c = chefe;
  if (!c.ativo || c.estado === 'entrada' || c.estado === 'derrotado') return;
  if (c.estado === 'tonto') v *= 1.5;
  if (fonte === 'aliado') {
    const piso = c.max * BASE.aliadoChefeMinimo;
    v = Math.min(v, Math.max(0, c.energia - piso));
    if (v <= 0) return;
  }
  c.energia -= v; c.flash = 0.06;
  if (!c.fase2 && c.energia < c.max * 0.5) {
    c.fase2 = true;
    aviso('Ele ficou mais rápido!', 1.8, true);
    fila.push({ x: D.arena.x - 10, z: D.arena.z - 12 }, { x: D.arena.x + 10, z: D.arena.z - 12 });
  }
  if (c.energia <= 0) {
    c.energia = 0; c.estado = 'derrotado'; c.t = 2.2;
    for (const d of drones) if (d.ativo) destruirDrone(d, false);
    fila = [];
    tocar.explosao();
  }
}

// ---------------------------------------------------------------- aliado
function atualizarAliado(dt) {
  const a = aliado;
  // rastro de onde o jogador passou (o aliado anda por ele: nunca atravessa árvore caída)
  const ult = rastro[rastro.length - 1];
  if (Math.hypot(jog.pos.x - ult.x, jog.pos.z - ult.z) > 1.2) {
    rastro.push({ x: jog.pos.x, z: jog.pos.z });
    if (rastro.length > 400) { rastro.shift(); a.idx = Math.max(0, a.idx - 1); }
  }
  const distJog = Math.hypot(jog.pos.x - a.pos.x, jog.pos.z - a.pos.z);
  if (distJog > 34) {
    // ficou muito para trás (tanque é rápido): reaparece alguns metros atrás do jogador
    let i = rastro.length - 1;
    while (i > 0 && Math.hypot(rastro[i].x - jog.pos.x, rastro[i].z - jog.pos.z) < 7) i--;
    a.pos.set(rastro[i].x, 0, rastro[i].z); a.idx = i;
  }
  let andando = false;
  const longe = jog.noTanque ? 7 : 4.5;
  if (distJog > longe) {
    while (a.idx < rastro.length - 1 && Math.hypot(rastro[a.idx].x - a.pos.x, rastro[a.idx].z - a.pos.z) < 0.9) a.idx++;
    const p = rastro[a.idx];
    const ex = p.x - a.pos.x, ez = p.z - a.pos.z, ed = Math.hypot(ex, ez);
    if (ed > 0.05) {
      const vel = distJog > 12 ? 9 : 6.3;
      const passo = Math.min(ed, vel * dt);
      a.pos.x += ex / ed * passo; a.pos.z += ez / ed * passo;
      a.yaw = Math.atan2(-ex, -ez); andando = true;
    }
  }
  mundo.limitar(a.pos, 0.35);

  // mira e atira com a escopeta
  a.espera -= dt;
  let alvo = null, md = 24;
  for (const d of drones) if (d.ativo) { const k = d.pos.distanceTo(a.pos); if (k < md) { md = k; alvo = d; } }
  if (!alvo && chefe.ativo && chefe.estado !== 'derrotado' && chefe.estado !== 'entrada' && chefe.pos.distanceTo(a.pos) < 28) alvo = chefe;
  if (alvo) {
    a.yaw = Math.atan2(-(alvo.pos.x - a.pos.x), -(alvo.pos.z - a.pos.z));
    if (a.espera <= 0) {
      a.espera = BASE.intervaloAliado * (0.85 + Math.random() * 0.3);
      tocar.escopeta();
      const boca = tmpV.set(a.pos.x - Math.sin(a.yaw) * 0.9, 1.0, a.pos.z - Math.cos(a.yaw) * 0.9);
      const centro = alvo.tipo === 'chefe' ? tmpV2.set(alvo.pos.x, alvo.pos.y + 1.8, alvo.pos.z) : tmpV2.copy(alvo.pos);
      for (let i = 0; i < 3; i++) traco(boca, new THREE.Vector3(centro.x + (Math.random() - 0.5) * 1.2, centro.y + (Math.random() - 0.5) * 1.2, centro.z + (Math.random() - 0.5) * 1.2), 0xffb060);
      a.clarao = 0.12;
      if (Math.random() < 0.75) causarDano(alvo, alvo.tipo === 'chefe' ? 5 : BASE.danoAliado, centro, 'aliado');
    }
  }
  a.anim += dt * (andando ? 9 : 0);
  const u = a.g.userData;
  u.pernaE.rotation.x = andando ? Math.sin(a.anim) * 0.5 : 0;
  u.pernaD.rotation.x = andando ? -Math.sin(a.anim) * 0.5 : 0;
  a.g.rotation.y += ((a.yaw - a.g.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 8);
  a.g.position.y = andando ? Math.abs(Math.sin(a.anim)) * 0.05 : 0;
  a.clarao = Math.max(0, a.clarao - dt);
  u.conjunto.position.z = a.clarao * 0.6;                      // coice da escopeta: braços e arma recuam juntos
}

// ---------------------------------------------------------------- jogador
function danoJogador(v) {
  if (jog.protecao > 0 || estado !== 'jogando') return;
  jog.energia -= v; jog.tremor = 0.18; flashDano(1);
  tocar.dano();
  if (jog.energia <= 0) { jog.energia = 0; perderVida(); }
}
let danoT = 0;
function flashDano(f) { danoT = 0.25 * f; $('danoTela').style.opacity = String(0.9 * f); }

function perderVida() {
  jog.vidas--; tocar.vida(); estado = 'morto'; soltarTudo();
  if (jog.noTanque) { jog.noTanque = false; tanque.g.userData.torre.visible = true; document.body.classList.remove('noTanque'); }
  if (jog.vidas <= 0) {
    aviso('As quatro vidas acabaram.\nA fase vai recomeçar!', 2.8);
    agendar(2.8, () => { comecarFase(numFase); });
  } else {
    aviso(`Você perdeu uma vida!\nRestam ${jog.vidas}`, 2);
    agendar(1.9, () => { colocarNoCheckpoint(); estado = 'jogando'; aviso('Vamos de novo!', 1.2, true); });
  }
}

function atualizarMarcos() {
  mundo.marcos.forEach((m, i) => m.luzM.color.set(i <= jog.cp ? 0x5bff7a : 0x777777));
}

function atualizarJogador(dt) {
  const mv = lerMovimento();
  if (mv.x || mv.y) $('controles').classList.add('joyUsado');
  const sens = entrada.usouToque ? Math.PI * 1.15 / Math.max(innerWidth, 480) : 0.0024;
  const gx = entrada.olharX * sens, gy = entrada.olharY * sens;
  entrada.olharX = entrada.olharY = 0;
  jog.giroTotal += Math.abs(gx) + Math.abs(gy);
  jog.balX = THREE.MathUtils.clamp((jog.balX || 0) + gx * 0.5, -0.07, 0.07);
  jog.balY = THREE.MathUtils.clamp((jog.balY || 0) + gy * 0.5, -0.05, 0.05);

  if (entrada.acao) {
    entrada.acao = false;
    if (jog.noTanque) sairTanque(); else if (pertoDoTanque()) entrarTanque();
  }
  if (entrada.golpe) { entrada.golpe = false; golpe(); }
  if (entrada.pausa) { entrada.pausa = false; pausar(); return; }

  jog.esperaTiro -= dt; jog.esperaGolpe -= dt; jog.esperaClique -= dt; tanque.espera -= dt;
  jog.protecao -= dt;

  if (!jog.noTanque) {
    jog.yaw -= gx; jog.pitch = THREE.MathUtils.clamp(jog.pitch - gy, -1.2, 1.2);
    const fx = -Math.sin(jog.yaw), fz = -Math.cos(jog.yaw), rx = Math.cos(jog.yaw), rz = -Math.sin(jog.yaw);
    const v = BASE.velocidadeJogador;
    const ax = jog.pos.x, az = jog.pos.z;
    jog.pos.x += (fx * mv.y + rx * mv.x) * v * dt;
    jog.pos.z += (fz * mv.y + rz * mv.x) * v * dt;
    mundo.limitar(jog.pos, 0.45);
    // não atravessa o tanque parado
    const tx = jog.pos.x - tanque.pos.x, tz = jog.pos.z - tanque.pos.z, td = Math.hypot(tx, tz);
    if (td < 2.5 && td > 0.01) { jog.pos.x = tanque.pos.x + tx / td * 2.5; jog.pos.z = tanque.pos.z + tz / td * 2.5; mundo.limitar(jog.pos, 0.45); }
    const andou = Math.hypot(jog.pos.x - ax, jog.pos.z - az);
    jog.andado += andou; jog.passo += andou * 1.6;
    // tiro
    if (entrada.atirando && jog.esperaTiro <= 0) {
      if (jog.municao > 0) atirarAK();
      else if (jog.esperaClique <= 0) {
        jog.esperaClique = 0.5; tocar.semMunicao();
        dica('Sem munição! Use o GOLPE de perto ou pegue uma caixa amarela.', 3);
      }
    }
    camera.position.set(jog.pos.x, 1.35 + Math.sin(jog.passo) * 0.035, jog.pos.z);
    camera.rotation.set(jog.pitch, jog.yaw, 0);
    if (pertoDoTanque() && !mostradas.has('entrar')) dica(T.entrar, 5, 'entrar');
  } else {
    // pilotando: joystick dirige, arrasto gira o canhão
    const t = tanque;
    t.torre -= gx; t.cano = THREE.MathUtils.clamp(t.cano - gy, -0.12, 0.32);
    t.rumo -= mv.x * BASE.giroTanque * dt * (mv.y < -0.2 ? -1 : 1);
    t.vel += (mv.y * BASE.velocidadeTanque - t.vel) * Math.min(1, dt * 3.2);
    const ax = t.pos.x, az = t.pos.z;
    t.pos.x += -Math.sin(t.rumo) * t.vel * dt; t.pos.z += -Math.cos(t.rumo) * t.vel * dt;
    mundo.limitar(t.pos, 2.1);
    const andou = Math.hypot(t.pos.x - ax, t.pos.z - az);
    if (andou < Math.abs(t.vel) * dt * 0.5) t.vel *= 0.6;
    jog.andado += andou;
    jog.pos.set(t.pos.x, 0, t.pos.z);
    jog.yaw = t.rumo + t.torre; jog.pitch = t.cano;
    if (entrada.atirando && t.espera <= 0) {
      if (jog.balas > 0) atirarCanhao();
      else if (jog.esperaClique <= 0) { jog.esperaClique = 0.8; tocar.semMunicao(); dica('Sem balas de canhão! Pegue caixas laranja ou saia do tanque.', 3); }
    }
    if (Math.abs(t.vel) > 0.5 && Math.random() < dt * 3) tocar.motor();
    camera.position.set(t.pos.x - Math.sin(jog.yaw) * 0.3, 2.45 + Math.sin(jog.andado * 2) * 0.02, t.pos.z - Math.cos(jog.yaw) * 0.3);
    camera.rotation.set(jog.pitch, jog.yaw, 0);
  }
  if (jog.tremor > 0) {
    jog.tremor -= dt;
    camera.position.x += (Math.random() - 0.5) * jog.tremor * 0.4; camera.position.y += (Math.random() - 0.5) * jog.tremor * 0.4;
  }
  // tanque no mundo
  tanque.g.rotation.y = tanque.rumo;
  tanque.g.userData.torre.rotation.y = tanque.torre;
  if (tanque.desativado && Math.random() < dt * 6) mundo.soltarChama(tanque.pos.x, 2, tanque.pos.z, 1.8, 1.4, true);

  // caixas de munição: basta passar por cima
  const raioPegar = jog.noTanque ? 3.4 : 1.7;
  for (const cx of mundo.caixas) {
    if (!cx.ativa) continue;
    if (Math.hypot(cx.x - jog.pos.x, cx.z - jog.pos.z) > raioPegar) continue;
    if (cx.tipo === 'ak' && jog.municao < BASE.municaoMaximaAK) {
      jog.municao = Math.min(BASE.municaoMaximaAK, jog.municao + cx.qtd); aviso('+' + cx.qtd + ' AK-47', 1, true);
    } else if (cx.tipo === 'canhao' && jog.balas < BASE.balasCanhaoMaximas) {
      jog.balas = Math.min(BASE.balasCanhaoMaximas, jog.balas + cx.qtd); aviso('+' + cx.qtd + ' balas de canhão', 1.2, true);
    } else continue;
    cx.ativa = false; cx.g.visible = false; cx.volta = 30; tocar.pegar();
  }
  for (let i = drops.length - 1; i >= 0; i--) {
    const dp = drops[i]; dp.vida -= dt; dp.g.rotation.y += dt * 3;
    if (Math.hypot(dp.g.position.x - jog.pos.x, dp.g.position.z - jog.pos.z) < raioPegar && jog.municao < BASE.municaoMaximaAK) {
      jog.municao = Math.min(BASE.municaoMaximaAK, jog.municao + 15); aviso('+15 AK-47', 1, true); tocar.pegar(); dp.vida = 0;
    }
    if (dp.vida <= 0) { cena.remove(dp.g); dp.g.geometry.dispose(); drops.splice(i, 1); }
  }
  // checkpoints
  if (!jog.chefeCp) for (let i = jog.cp + 1; i < D.checkpoints.length; i++) {
    const cp = D.checkpoints[i];
    if (Math.hypot(cp.x - jog.pos.x, cp.z - jog.pos.z) < 7) { jog.cp = i; atualizarMarcos(); aviso('Checkpoint!', 1.2, true); }
  }
}

function atualizarVM(dt) {
  const noT = jog.noTanque;
  ak.visible = !noT; painel.visible = noT;
  jog.recuo = Math.max(0, jog.recuo - dt * 9);
  const mexendo = Math.hypot(entrada.mover.x, entrada.mover.y);
  const bob = Math.sin(jog.passo) * 0.012 * mexendo;
  if (!noT) {
    jog.golpeAnim = Math.max(0, jog.golpeAnim - dt);
    // golpe: a arma desce para a direita, a mão esquerda solta o guarda-mão e o punho vai à frente
    const k = jog.golpeAnim > 0 ? 1 - jog.golpeAnim / 0.3 : 0;
    const desvia = jog.golpeAnim > 0 ? Math.min(1, Math.sin(k * Math.PI) * 1.6) : 0;
    const soco = jog.golpeAnim > 0 ? Math.sin(Math.min(1, k * 1.25) * Math.PI) : 0;
    ak.position.set(0.17 + desvia * 0.14, -0.175 + bob - desvia * 0.18, -0.44 + jog.recuo * 0.03);
    ak.rotation.set(jog.recuo * 0.06 - desvia * 0.35, 0.1 + desvia * 0.25, -desvia * 0.45);
    maos.e.visible = desvia < 0.35;
    punho.visible = !maos.e.visible;
    punho.position.set(-0.2 + soco * 0.14, -0.26 + soco * 0.12, -0.3 - soco * 0.3);
    punho.rotation.set(0.2 - soco * 0.2, -0.2 + soco * 0.2, 0);
    // balanço: a arma fica um pouco para trás quando a mira gira
    jog.balX *= Math.max(0, 1 - dt * 7); jog.balY *= Math.max(0, 1 - dt * 7);
    armaVM.rotation.set(jog.balY, jog.balX, 0);
    const cl = ak.userData.clarao;
    cl.visible = jog.recuo > 0.65; cl.rotation.z = Math.random() * 6;
  } else {
    punho.visible = false;
    painel.position.set(0, bob * 0.5, jog.recuo * 0.08);
    painel.userData.alavE.rotation.x = -0.4 - entrada.mover.y * 0.3 - entrada.mover.x * 0.2;
    painel.userData.alavD.rotation.x = -0.4 - entrada.mover.y * 0.3 + entrada.mover.x * 0.2;
  }
}

// ---------------------------------------------------------------- HUD
const hudCache = {};
function hudSet(id, valor, fn) { if (hudCache[id] === valor) return; hudCache[id] = valor; fn(valor); }
function atualizarHUD(dt) {
  hudSet('vidas', jog.vidas, v => {
    $('hudVidas').innerHTML = Array.from({ length: BASE.vidasPorFase }, (_, i) => `<span class="vida${i < v ? '' : ' perdida'}"></span>`).join('');
  });
  hudSet('en', Math.ceil(jog.energia) + '/' + jog.energiaMax, () => {
    $('barraEnergia').firstElementChild.style.width = (jog.energia / jog.energiaMax * 100) + '%';
    $('txtEnergia').textContent = Math.ceil(jog.energia);
  });
  hudSet('tq', Math.ceil(tanque.resist) + '/' + tanque.max + tanque.desativado, () => {
    $('barraTanque').firstElementChild.style.width = (tanque.resist / tanque.max * 100) + '%';
    $('txtTanque').textContent = Math.ceil(tanque.resist);
    $('linhaTanque').classList.toggle('desativado', tanque.desativado);
  });
  hudSet('ak', jog.municao, v => { $('txtAK').textContent = v; $('munAK').classList.toggle('zerado', v <= 0); $('btGolpe').classList.toggle('pulsar', v <= 0); });
  hudSet('can', jog.balas, v => { $('txtCanhao').textContent = v; $('munCanhao').classList.toggle('zerado', v <= 0); });
  hudSet('noT', jog.noTanque, v => {
    $('munAK').classList.toggle('ativo', !v); $('munCanhao').classList.toggle('ativo', v);
    $('molduraTanque').classList.toggle('oculto', !v); $('mira').classList.toggle('tanque', v);
  });
  const mostrarBt = jog.noTanque || pertoDoTanque();
  const txtBt = jog.noTanque ? 'SAIR' : 'ENTRAR';
  hudSet('bt', mostrarBt + txtBt, () => { $('btTanque').classList.toggle('oculto', !mostrarBt); $('btTanque').textContent = txtBt; });
  if (dicaT > 0 && dicaT < 90) { dicaT -= dt; if (dicaT <= 0) esconderDica(); }
  if (avisoT > 0) { avisoT -= dt; if (avisoT <= 0) $('aviso').classList.add('oculto'); }
  if (danoT > 0) { danoT -= dt; if (danoT <= 0) $('danoTela').style.opacity = '0'; }
  if (acertoT > 0) { acertoT -= dt; if (acertoT <= 0) $('mira').classList.remove('acerto'); }
  const prot = jog.protecao > 0 && Math.sin(performance.now() * 0.02) > 0;
  hudSet('prot', prot, v => { $('painelEsq').style.outline = v ? '2px solid #37e8ff' : 'none'; });
}

// ---------------------------------------------------------------- vitória e melhoria
function vitoria() {
  estado = 'vitoria'; entrada.ativo = false; soltarTudo();
  tocar.vitoria();
  aviso(fase.mensagemFinal || 'VITÓRIA!', fase.mensagemFinal ? 6 : 3);
  $('chefe').classList.add('oculto');
  // confete
  for (let i = 0; i < 4; i++) agendar(i * 0.4, () => soltarFaiscas(tmpV.set(camera.position.x - Math.sin(jog.yaw) * 5, 4, camera.position.z - Math.cos(jog.yaw) * 5), 12, [0xff5a5a, 0x5aff7a, 0x5ab4ff, 0xffe14a][i], 8, 0.35));
  agendar(fase.mensagemFinal ? 6 : 3, abrirMelhoria);
}
function abrirMelhoria() {
  if (document.pointerLockElement) document.exitPointerLock();
  const c = salvar.contarMelhorias(dados);
  const box = $('cartasMelhoria'); box.innerHTML = '';
  for (const m of MELHORIAS) {
    const b = document.createElement('button'); b.className = 'carta';
    b.innerHTML = `<span class="ic">${m.icone}</span><span class="t">${m.titulo}</span><span class="x">${m.texto}</span><span class="q">você tem ×${c[m.id]}</span>`;
    b.onclick = () => escolherMelhoria(m.id);
    box.appendChild(b);
  }
  estado = 'tela';
  mostrarTela('telaMelhoria');
}
function escolherMelhoria(id) {
  tocar.pegar();
  dados.melhorias[numFase] = id;
  dados.desbloqueada = Math.max(dados.desbloqueada, Math.min(10, numFase + 1));
  salvar.gravar(dados);
  const prox = FASES[numFase];
  if (!prox) {
    $('proxTitulo').textContent = 'Parabéns, Theo! Você salvou a floresta!';
    $('proxTexto').textContent = 'Você venceu as dez fases.';
    $('btProxJogar').textContent = 'Jogar a fase 1 de novo';
    $('btProxJogar').onclick = () => comecarFase(1);
  } else if (prox.implementada) {
    $('proxTitulo').textContent = `Fase ${prox.numero}: ${prox.chefe}`;
    $('proxTexto').textContent = prox.resumo;
    $('btProxJogar').textContent = 'Começar a fase ' + prox.numero;
    $('btProxJogar').onclick = () => comecarFase(prox.numero);
  } else {
    $('proxTitulo').textContent = `Fase ${prox.numero}: ${prox.chefe}`;
    $('proxTexto').textContent = 'Esta fase ainda está em construção. A melhoria ficou guardada. Enquanto isso, dá para jogar a fase 1 de novo e treinar!';
    $('btProxJogar').textContent = 'Jogar a fase 1 de novo';
    $('btProxJogar').onclick = () => comecarFase(1);
  }
  mostrarTela('telaProxima');
}

// ---------------------------------------------------------------- laço
let ultimo = performance.now(), quadroN = 0, medT = 0, medN = 0;
function atualizar(dt) {
  for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); } }
  if (estado === 'jogando') { atualizarJogador(dt); atualizarTutorial(dt); }
  if (estado === 'tela' || estado === 'menu' || estado === 'pausado') return;
  atualizarAliado(dt);
  atualizarDrones(dt);
  atualizarChefe(dt);
  atualizarProjeteis(dt);
  mundo.atualizar(dt, jog.pos);
  for (const t of tracos) if (t.vida > 0) { t.vida -= dt; t.l.material.opacity = t.vida / 0.07 * 0.9; if (t.vida <= 0) t.l.visible = false; }
  for (const f of faiscas) if (f.vida > 0) {
    f.vida -= dt; f.v.y -= 9 * dt; f.s.position.addScaledVector(f.v, dt); f.s.scale.setScalar(f.tam * Math.max(0.2, f.vida * 2));
    if (f.vida <= 0) f.s.visible = false;
  }
  for (let i = explosoes.length - 1; i >= 0; i--) {
    const e = explosoes[i]; e.t += dt; const k = e.t / 0.4;
    e.m.scale.setScalar(e.raio * (0.3 + k)); e.m.material.opacity = 0.8 * (1 - k);
    if (k >= 1) { cena.remove(e.m); e.m.material.dispose(); explosoes.splice(i, 1); }
  }
  atualizarVM(dt);
  atualizarHUD(dt);
}

function quadro(t) {
  requestAnimationFrame(quadro);
  const dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t;
  quadroN++;
  if (estado === 'menu') {
    // fundo do menu: câmera passeando devagar pela floresta
    const a = t * 0.00005;
    camera.position.set(Math.sin(a) * 3, 3.2, 6 - (a * 40 % 30));
    camera.rotation.set(-0.08, Math.sin(a * 3) * 0.3, 0);
    mundo && mundo.atualizar(dt, { z: 999 });
  } else atualizar(dt);
  const ativo = estado === 'jogando' || estado === 'morto' || estado === 'vitoria';
  if (!ativo && quadroN % 3) return;      // parado: desenha menos para poupar bateria
  renderer.clear();
  renderer.render(cena, camera);
  if (ativo) { renderer.clearDepth(); renderer.render(cenaVM, camVM); }
  // qualidade automática: se o aparelho não aguentar, baixa a resolução
  if (estado === 'jogando') {
    medT += dt; medN++;
    if (medT > 3) {
      const fps = medN / medT; medT = 0; medN = 0;
      if (fps < 40 && razaoPixel > 0.7) { razaoPixel = Math.max(0.7, razaoPixel - 0.2); renderer.setPixelRatio(razaoPixel); redimensionar(); }
      window.__cmFps = Math.round(fps);
    }
  }
}

// ---------------------------------------------------------------- início
montarControles({
  canvas, zonaJoy: $('zonaJoy'), zonaOlhar: $('zonaOlhar'), base: $('base'), pino: $('pino'),
  btAtirar: $('btAtirar'), btGolpe: $('btGolpe'), btTanque: $('btTanque'), btPausa: $('btPausa'),
});
redimensionar();
montarFase(1);
irParaMenu();
requestAnimationFrame(quadro);

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// ganchos para teste automático (não interferem no jogo)
window.__cm = {
  get estado() { return estado; }, jog, entrada,
  get tanque() { return tanque; }, get aliado() { return aliado; }, get chefe() { return chefe; },
  get drones() { return drones; }, get mundo() { return mundo; }, get dados() { return dados; },
  comecarFase, pausar, retomar, danoJogador, renderer, camera,
};
