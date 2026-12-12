// Progresso guardado no próprio aparelho (localStorage), um para cada jogador (nome).
// Cada jogador tem: fases liberadas, melhorias escolhidas e a partida em andamento (até qual checkpoint chegou).
const CHAVE = 'cameraman-floresta-v2', ANTIGA = 'cameraman-floresta-v1';

function perfilNovo() {
  return {
    desbloqueada: 1,           // maior fase liberada
    melhorias: {},             // { "1": "energia", "2": "dano", ... } uma escolha por fase vencida
    jaJogou: false,
    partida: null,             // partida em andamento: fase, checkpoint, vidas, munição, caixas já pegas...
    recordes: {},              // { "1": { pontos, tempo, estrelas } } melhor pontuação de cada fase
  };
}
function basePadrao() {
  return {
    perfis: {}, atual: null, herdado: null,
    som: { ligado: true, volume: 0.8 },
    graficos: 'auto',          // auto | alta | media | baixa
    mira: 1,                   // velocidade da mira (0,5 a 2)
    tiroAuto: false,           // atira sozinho quando a mira está em cima do robô
  };
}

export function carregar() {
  let base = basePadrao();
  try {
    const t = localStorage.getItem(CHAVE);
    if (t) {
      const lido = JSON.parse(t);
      base = Object.assign(base, lido);
      base.som = Object.assign(basePadrao().som, lido.som || {});
    } else {
      // quem já jogava antes de existir o nome: o progresso antigo vai para o primeiro nome digitado
      const v = localStorage.getItem(ANTIGA);
      if (v) {
        const a = JSON.parse(v);
        if (a.som) base.som = Object.assign(base.som, a.som);
        if (a.graficos) base.graficos = a.graficos;
        if (a.mira) base.mira = a.mira;
        if (a.jaJogou) base.herdado = Object.assign(perfilNovo(), { desbloqueada: a.desbloqueada || 1, melhorias: a.melhorias || {}, jaJogou: true });
      }
    }
  } catch (e) { base = basePadrao(); }
  for (const n in base.perfis) base.perfis[n] = Object.assign(perfilNovo(), base.perfis[n]);      // perfil antigo ganha os campos novos
  if (base.herdado) base.herdado = Object.assign(perfilNovo(), base.herdado);
  const vazio = perfilNovo();
  const d = { base };
  const campoPerfil = c => Object.defineProperty(d, c, { get: () => (base.perfis[base.atual] || vazio)[c], set: v => { if (base.perfis[base.atual]) base.perfis[base.atual][c] = v; }, enumerable: true });
  ['desbloqueada', 'melhorias', 'jaJogou', 'partida', 'recordes'].forEach(campoPerfil);
  const campoBase = c => Object.defineProperty(d, c, { get: () => base[c], set: v => { base[c] = v; }, enumerable: true });
  ['som', 'graficos', 'mira', 'tiroAuto', 'atual'].forEach(campoBase);
  return d;
}

export function gravar(d) {
  try { localStorage.setItem(CHAVE, JSON.stringify(d.base)); } catch (e) { /* sem espaço: segue sem gravar */ }
}

export function limparNome(txt) { return String(txt || '').replace(/\s+/g, ' ').trim().slice(0, 14); }

// lista dos jogadores deste aparelho, com um resumo de cada um
export function jogadores(d) {
  return Object.keys(d.base.perfis).map(nome => {
    const p = d.base.perfis[nome];
    return { nome, fase: p.partida ? p.partida.fase : Math.min(p.desbloqueada, 10), emAndamento: !!p.partida, melhorias: Object.keys(p.melhorias).length, pontos: somaRecordes(p.recordes) };
  });
}

// entra com um nome: usa o jogador que já existe (sem diferenciar maiúscula) ou cria um novo
export function entrar(d, nomeDigitado) {
  const nome = limparNome(nomeDigitado);
  if (!nome) return false;
  const existente = Object.keys(d.base.perfis).find(n => n.toLowerCase() === nome.toLowerCase());
  if (existente) d.base.atual = existente;
  else {
    d.base.perfis[nome] = d.base.herdado || perfilNovo();
    d.base.herdado = null;
    d.base.atual = nome;
  }
  gravar(d);
  return true;
}

// recomeça do zero o jogador atual (o nome e os ajustes ficam)
export function novaPartida(d) {
  if (d.base.atual) d.base.perfis[d.base.atual] = perfilNovo();
  gravar(d);
  return d;
}

// Conta as melhorias escolhidas (uma por fase vencida; repetir a fase troca a escolha daquela fase).
export function contarMelhorias(d) {
  const c = { energia: 0, dano: 0, tanque: 0 };
  const m = d.melhorias || {};
  for (const k in m) { if (c[m[k]] !== undefined) c[m[k]]++; }
  return c;
}

// soma da melhor pontuação de cada fase
export function somaRecordes(r) { let t = 0; for (const k in r || {}) t += (r[k] && r[k].pontos) || 0; return t; }
export function totalPontos(d) { return somaRecordes(d.recordes); }
