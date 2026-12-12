// Instalação como aplicativo (ícone próprio na tela do aparelho, sem a marca do navegador)
// e atualização automática: quando sai versão nova, o jogo baixa sozinho e recarrega uma vez.
const $ = id => document.getElementById(id);
const CHAVE_PULAR = 'cameraman-sem-instalar';
let podeAgora = () => true, pendente = false, recarregou = false, ultimaVerificacao = 0, avisoTimer = 0;

function avisar(txt, some = 0) {
  const el = $('avisoAtualizar'); if (!el) return;
  el.textContent = txt; el.classList.toggle('oculto', !txt);
  clearTimeout(avisoTimer);
  if (txt && some) avisoTimer = setTimeout(() => avisar(''), some);
}

function recarregar() {
  if (recarregou) return; recarregou = true;
  avisar('Atualizando o jogo...');
  setTimeout(() => location.reload(), 600);
}

const temSW = () => 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
// no computador de desenvolvimento (127.0.0.1) o jogo não guarda cópia, para a edição aparecer na hora
const local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && !/[?&]sw\b/.test(location.search);

function verificar(forcar) {
  if (!temSW() || local || navigator.onLine === false) return;
  if (!forcar && Date.now() - ultimaVerificacao < 120000) return;
  ultimaVerificacao = Date.now();
  navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
}

async function atualizarAgora() {
  avisar('Procurando versão nova...');
  try {
    if (navigator.onLine === false) throw new Error('sem rede');
    const r = await fetch('sw.js?checar=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('falhou');
  } catch (e) { avisar('Sem internet. Ligue o Wi-Fi e toque de novo.', 5000); return; }
  if (!temSW() || local) { recarregar(); return; }
  try {
    const r = await navigator.serviceWorker.getRegistration();
    if (!r) { recarregar(); return; }
    await r.update();
    if (r.installing || r.waiting) {
      avisar('Baixando a versão nova...');
      setTimeout(recarregar, 20000);          // se demorar demais, recarrega assim mesmo
      return;
    }
  } catch (e) {}
  avisar('O jogo já está na versão mais nova.', 4000);
}

// ---------------- tela de instalar (só aparece no navegador do celular ou tablet; no app instalado, nunca)
function telaInstalar(movel) {
  const tela = $('telaInstalar'); if (!tela) return;
  const instalado = matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const forcar = /[?&]instalar\b/.test(location.search);
  let pulou = false; try { pulou = localStorage.getItem(CHAVE_PULAR) === '1'; } catch (e) {}
  if (!forcar && (instalado || !movel || location.protocol !== 'https:' || pulou)) return;
  tela.classList.remove('oculto');
  const msg = $('instMsg'), passos = $('instPassos');
  const ua = navigator.userAgent || '';
  const iphone = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const dentroDeApp = /FBAN|FBAV|Instagram|WhatsApp|Line[/]/i.test(ua) || /; wv[)]/.test(ua);
  function mostrarPassos() {
    let h;
    if (iphone) h = '<b>No iPhone ou iPad:</b><br>1. Abra este link no <b>Safari</b>.<br>2. Toque em <b>Compartilhar</b> (o quadrado com a seta para cima).<br>3. Toque em <b>Adicionar à Tela de Início</b> e depois em <b>Adicionar</b>.';
    else if (dentroDeApp) h = '<b>Abra no navegador primeiro:</b><br>1. Toque nos <b>três pontinhos</b> lá em cima.<br>2. Toque em <b>Abrir no Chrome</b> (ou Abrir no navegador).<br>3. Lá, toque de novo em <b>INSTALAR AGORA</b>.';
    else h = '<b>Se não abriu a janela de instalar:</b><br>1. Toque nos <b>três pontinhos</b> do navegador.<br>2. Toque em <b>Instalar app</b> (não em "criar atalho").<br>3. Confirme em <b>Instalar</b>.';
    passos.innerHTML = h; passos.classList.remove('oculto');
  }
  if (iphone || dentroDeApp) mostrarPassos();
  $('btInstalar').addEventListener('click', async () => {
    const ev = window.__instalar;
    if (!ev) { mostrarPassos(); return; }
    try {
      ev.prompt();
      const r = await ev.userChoice;
      window.__instalar = null;
      msg.textContent = r && r.outcome === 'accepted' ? 'Pronto! O ícone "Batalha na Floresta" vai aparecer na tela do aparelho.' : 'Instalação cancelada. Toque de novo quando quiser.';
    } catch (e) { mostrarPassos(); }
  });
  addEventListener('appinstalled', () => { msg.textContent = 'Instalado! Feche esta página e abra pelo ícone "Batalha na Floresta".'; passos.classList.add('oculto'); });
  $('btSemInstalar').addEventListener('click', () => {
    try { localStorage.setItem(CHAVE_PULAR, '1'); } catch (e) {}
    tela.classList.add('oculto');
  });
}

// opc.podeRecarregar(): diz se dá para recarregar agora (no meio da partida, espera voltar ao menu)
export function iniciar(opc) {
  podeAgora = opc.podeRecarregar;
  telaInstalar(opc.movel);
  const bt = $('btAtualizar');
  if (bt) bt.addEventListener('click', atualizarAgora);
  if (!temSW() || local) return;
  const tinhaVersao = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!tinhaVersao) return;                  // primeira vez que o jogo é guardado no aparelho: nada a recarregar
    if (podeAgora()) recarregar(); else pendente = true;
  });
  navigator.serviceWorker.register('sw.js').then(r => { r.update().catch(() => {}); }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) verificar(false); });
  addEventListener('online', () => verificar(true));
}

// chamado toda vez que o jogador volta ao menu
export function aoVoltarMenu() {
  if (pendente) recarregar(); else verificar(false);
}
