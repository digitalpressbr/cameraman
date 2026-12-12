// Controles: toque (joystick, arrasto para mirar, botões) e teclado/mouse para teste no computador.
export const entrada = {
  mover: { x: 0, y: 0 },       // y > 0 = para frente
  olharX: 0, olharY: 0,        // deslocamento acumulado (px) desde o último quadro
  atirando: false,
  golpe: false,                // pulso: lido e zerado pelo jogo
  acao: false,                 // pulso: entrar/sair do tanque
  pausa: false,                // pulso
  usouToque: false,
  ativo: false,                // só aceita comandos durante a partida
};

const teclas = new Set();
let joy = null;                // { id, cx, cy, x, y }
let olhar = null;              // { id, x, y }
let tiroId = null, tiroX = 0, tiroY = 0;
let raioJoy = 60;
let el = {};

export function tocaTela() {
  // celular e tablet: dedo é o ponteiro principal. Notebook com tela de toque continua no modo teclado/mouse.
  if (matchMedia('(pointer: coarse)').matches) return true;
  return navigator.maxTouchPoints > 0 && !matchMedia('(hover: hover)').matches;
}

export function montarControles(dom) {
  el = dom;
  const { zonaJoy, zonaOlhar, base, pino, btAtirar, btGolpe, btTanque, btPausa, canvas } = dom;

  // nada de rolagem, zoom ou menu de toque longo
  for (const ev of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) {
    document.addEventListener(ev, e => e.preventDefault(), { passive: false });
  }
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || entrada.ativo) e.preventDefault(); }, { passive: false });

  // ---- joystick flutuante: aparece onde o dedo tocar no lado esquerdo
  zonaJoy.addEventListener('pointerdown', e => {
    if (!entrada.ativo || joy) return;
    e.preventDefault();
    entrada.usouToque = e.pointerType !== 'mouse';
    try { zonaJoy.setPointerCapture(e.pointerId); } catch (_) {}
    raioJoy = Math.max(45, Math.min(80, Math.min(innerWidth, innerHeight) * 0.13));
    joy = { id: e.pointerId, cx: e.clientX, cy: e.clientY, x: 0, y: 0 };
    base.style.width = base.style.height = raioJoy * 2 + 'px';
    base.style.left = (e.clientX - raioJoy) + 'px';
    base.style.top = (e.clientY - raioJoy) + 'px';
    base.classList.add('visivel');
    moverPino(0, 0);
  });
  zonaJoy.addEventListener('pointermove', e => {
    if (!joy || e.pointerId !== joy.id) return;
    e.preventDefault();
    let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy;
    const d = Math.hypot(dx, dy);
    if (d > raioJoy) { dx *= raioJoy / d; dy *= raioJoy / d; }
    joy.x = dx / raioJoy; joy.y = -dy / raioJoy;
    moverPino(dx, dy);
  });
  const soltarJoy = e => {
    if (!joy || e.pointerId !== joy.id) return;
    joy = null; base.classList.remove('visivel');
  };
  zonaJoy.addEventListener('pointerup', soltarJoy);
  zonaJoy.addEventListener('pointercancel', soltarJoy);
  zonaJoy.addEventListener('lostpointercapture', soltarJoy);

  function moverPino(dx, dy) { pino.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; }

  // ---- arrasto para mirar (lado direito)
  zonaOlhar.addEventListener('pointerdown', e => {
    if (!entrada.ativo) return;
    if (e.pointerType === 'mouse') {                 // computador: trava o mouse e mira com ele
      if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
      return;
    }
    if (olhar) return;
    e.preventDefault();
    entrada.usouToque = true;
    try { zonaOlhar.setPointerCapture(e.pointerId); } catch (_) {}
    olhar = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  zonaOlhar.addEventListener('pointermove', e => {
    if (!olhar || e.pointerId !== olhar.id) return;
    e.preventDefault();
    entrada.olharX += e.clientX - olhar.x; entrada.olharY += e.clientY - olhar.y;
    olhar.x = e.clientX; olhar.y = e.clientY;
  });
  const soltarOlhar = e => { if (olhar && e.pointerId === olhar.id) olhar = null; };
  zonaOlhar.addEventListener('pointerup', soltarOlhar);
  zonaOlhar.addEventListener('pointercancel', soltarOlhar);
  zonaOlhar.addEventListener('lostpointercapture', soltarOlhar);

  // ---- botão de tiro: segurar = rajada; arrastar o dedo em cima dele também mira
  btAtirar.addEventListener('pointerdown', e => {
    if (!entrada.ativo) return;
    e.preventDefault(); e.stopPropagation();
    try { btAtirar.setPointerCapture(e.pointerId); } catch (_) {}
    tiroId = e.pointerId; tiroX = e.clientX; tiroY = e.clientY;
    entrada.atirando = true; btAtirar.classList.add('apertado');
  });
  btAtirar.addEventListener('pointermove', e => {
    if (e.pointerId !== tiroId) return;
    e.preventDefault();
    entrada.olharX += (e.clientX - tiroX) * 0.8; entrada.olharY += (e.clientY - tiroY) * 0.8;
    tiroX = e.clientX; tiroY = e.clientY;
  });
  const soltarTiro = e => {
    if (e.pointerId !== tiroId) return;
    tiroId = null; entrada.atirando = false; btAtirar.classList.remove('apertado');
  };
  btAtirar.addEventListener('pointerup', soltarTiro);
  btAtirar.addEventListener('pointercancel', soltarTiro);
  btAtirar.addEventListener('lostpointercapture', soltarTiro);

  // ---- botões de toque simples
  const pulso = (bt, campo) => {
    bt.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      if (campo !== 'pausa' && !entrada.ativo) return;
      entrada[campo] = true; bt.classList.add('apertado');
    });
    const solta = () => bt.classList.remove('apertado');
    bt.addEventListener('pointerup', solta); bt.addEventListener('pointercancel', solta); bt.addEventListener('pointerleave', solta);
  };
  pulso(btGolpe, 'golpe'); pulso(btTanque, 'acao'); pulso(btPausa, 'pausa');

  // ---- teclado e mouse
  addEventListener('keydown', e => {
    if (e.repeat) return;
    const k = e.code;
    teclas.add(k);
    if (!entrada.ativo) return;
    if (k === 'KeyF') entrada.golpe = true;
    if (k === 'KeyE') entrada.acao = true;
    if (k === 'KeyP' || k === 'Escape') entrada.pausa = true;
    if (k === 'Space') { entrada.atirando = true; e.preventDefault(); }
  });
  addEventListener('keyup', e => {
    teclas.delete(e.code);
    if (e.code === 'Space' && tiroId === null && !mouseTiro) entrada.atirando = false;
  });
  addEventListener('blur', () => { teclas.clear(); entrada.atirando = false; joy = null; olhar = null; base.classList.remove('visivel'); });

  let mouseTiro = false;
  document.addEventListener('mousemove', e => {
    if (document.pointerLockElement === canvas && entrada.ativo) {
      entrada.olharX += e.movementX; entrada.olharY += e.movementY;
    }
  });
  document.addEventListener('mousedown', e => {
    if (document.pointerLockElement === canvas && entrada.ativo && e.button === 0) { mouseTiro = true; entrada.atirando = true; }
    if (document.pointerLockElement === canvas && entrada.ativo && e.button === 2) entrada.golpe = true;
  });
  document.addEventListener('mouseup', e => {
    if (e.button === 0 && mouseTiro) { mouseTiro = false; if (tiroId === null && !teclas.has('Space')) entrada.atirando = false; }
  });
}

// Chamado a cada quadro: junta joystick e teclado.
export function lerMovimento() {
  let x = 0, y = 0;
  if (teclas.has('KeyW') || teclas.has('ArrowUp')) y += 1;
  if (teclas.has('KeyS') || teclas.has('ArrowDown')) y -= 1;
  if (teclas.has('KeyD') || teclas.has('ArrowRight')) x += 1;
  if (teclas.has('KeyA') || teclas.has('ArrowLeft')) x -= 1;
  if (joy) {
    // zona morta pequena e resposta suave
    const m = Math.hypot(joy.x, joy.y);
    if (m > 0.12) { const k = (m - 0.12) / 0.88 / m; x += joy.x * k; y += joy.y * k; }
  }
  const m = Math.hypot(x, y);
  if (m > 1) { x /= m; y /= m; }
  entrada.mover.x = x; entrada.mover.y = y;
  return entrada.mover;
}

export function soltarTudo() {
  joy = null; olhar = null; tiroId = null;
  entrada.atirando = false; entrada.golpe = false; entrada.acao = false; entrada.pausa = false;
  entrada.olharX = 0; entrada.olharY = 0;
  if (el.base) el.base.classList.remove('visivel');
  if (el.btAtirar) el.btAtirar.classList.remove('apertado');
}
