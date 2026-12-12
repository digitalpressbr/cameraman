// Progresso guardado no próprio aparelho (localStorage).
const CHAVE = 'cameraman-floresta-v1';

function padrao() {
  return {
    desbloqueada: 1,           // maior fase liberada
    melhorias: {},             // { "1": "energia", "2": "dano", ... } uma escolha por fase vencida
    som: { ligado: true, volume: 0.8 },
    graficos: 'auto',          // auto | alta | media | baixa
    mira: 1,                   // sensibilidade da mira (0,5 a 2)
    jaJogou: false,
  };
}

export function carregar() {
  try {
    const t = localStorage.getItem(CHAVE);
    if (!t) return padrao();
    const d = Object.assign(padrao(), JSON.parse(t));
    d.som = Object.assign(padrao().som, d.som || {});
    d.melhorias = d.melhorias || {};
    return d;
  } catch (e) { return padrao(); }
}

export function gravar(d) {
  try { localStorage.setItem(CHAVE, JSON.stringify(d)); } catch (e) { /* sem espaço: segue sem gravar */ }
}

export function novaPartida(d) {
  const n = padrao();
  n.som = d.som; n.graficos = d.graficos; n.mira = d.mira;     // preferências ficam
  gravar(n);
  return n;
}

// Conta as melhorias escolhidas (uma por fase vencida; repetir a fase troca a escolha daquela fase).
export function contarMelhorias(d) {
  const c = { energia: 0, dano: 0, tanque: 0 };
  for (const k in d.melhorias) { const m = d.melhorias[k]; if (c[m] !== undefined) c[m]++; }
  return c;
}
