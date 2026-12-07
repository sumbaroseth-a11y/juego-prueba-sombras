'use strict';
/* =====================================================================
   TRES JUEGOS MORTALES  ·  animacion.js
   Videojuego de terror hecho con Canvas 2D (HTML + CSS + JavaScript)
   Juego 1: Duerme al bebé (20 jugadores -> 10)
   Juego 2: Ajedrez humano (10 jugadores -> 3)
   Juego 3: Escondidas (3 jugadores -> 1 sobreviviente)
   ===================================================================== */

/* ---------- 1. Referencias y utilidades ---------- */
const cv = document.getElementById('lienzo');
const ctx = cv.getContext('2d');
const W = cv.width, H = cv.height;                 // 960 x 600
const panel = document.getElementById('panel');
const pT = document.getElementById('pTitulo');
const pX = document.getElementById('pTexto');
const pB = document.getElementById('pBoton');
const btnMudo = document.getElementById('mudo');

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2);
const lerp = (a, b, k) => a + (b - a) * k;
const eio = k => { k = clamp(k, 0, 1); return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; };
const pick = a => a[Math.floor(Math.random() * a.length)];
function mezclar(a) {                               // Fisher-Yates
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function rr(x, y, w, h, r) {                        // rectángulo redondeado
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function texto(s, x, y, tam, col = '#fff', alin = 'left', fam = "'Special Elite','Courier New',monospace") {
  ctx.font = tam + 'px ' + fam; ctx.fillStyle = col; ctx.textAlign = alin; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

/* ---------- 2. Estado global ---------- */
let estado = 'menu';        // menu | carta | juego
let juego = 0;              // 1, 2 o 3
let t = 0;                  // tiempo total (segundos)
let sacudida = 0;           // intensidad de la sacudida de pantalla
let destello = 0;           // destello rojo / blanco
let destelloCol = '230,30,40';
let mensaje = '', mensajeT = 0;
let vivos = 20;             // jugadores que siguen con vida
function aviso(s, seg = 2.2) { mensaje = s; mensajeT = seg; }

/* ---------- 3. Entradas: puntero (clic) y teclado ---------- */
const raton = { x: W / 2, y: H / 2, abajo: false, vel: 0, _px: W / 2, _py: H / 2 };
function posEvento(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
cv.addEventListener('pointermove', e => { const p = posEvento(e); raton.x = p.x; raton.y = p.y; });
cv.addEventListener('pointerdown', e => {
  const p = posEvento(e); raton.x = p.x; raton.y = p.y; raton.abajo = true;
  A.init(); alClic(p.x, p.y);
});
window.addEventListener('pointerup', () => { raton.abajo = false; });

const teclas = {};
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (!teclas[k] && k === 'e') alTeclaE();
  if (!teclas[k] && k === 'm') alternarSonido();
  teclas[k] = true;
});
window.addEventListener('keyup', e => { teclas[e.key.toLowerCase()] = false; });
btnMudo.addEventListener('click', () => { A.init(); alternarSonido(); });
function alternarSonido() { A.set(!A.mudo); btnMudo.textContent = A.mudo ? '🔇' : '🔊'; }

/* ---------- 4. Sonido generado con Web Audio (mejora creativa con IA) ---------- */
const A = {
  ctx: null, master: null, mudo: false,
  init() {
    if (this.ctx) return;
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      this.ctx = new C(); this.master = this.ctx.createGain();
      this.master.gain.value = this.mudo ? 0 : .7; this.master.connect(this.ctx.destination);
      // zumbido grave de ambiente (dos sierras desafinadas + filtro que respira)
      const o1 = this.ctx.createOscillator(), o2 = this.ctx.createOscillator();
      const f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      const l = this.ctx.createOscillator(), lg = this.ctx.createGain();
      o1.type = o2.type = 'sawtooth'; o1.frequency.value = 48; o2.frequency.value = 48.7;
      f.type = 'lowpass'; f.frequency.value = 170; g.gain.value = .05;
      l.frequency.value = .15; lg.gain.value = 60; l.connect(lg); lg.connect(f.frequency);
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.master);
      o1.start(); o2.start(); l.start();
    } catch (e) { this.ctx = null; }
  },
  set(m) { this.mudo = m; if (this.master) this.master.gain.value = m ? 0 : .7; },
  tono(f, d, tipo = 'sine', v = .2, f2) {
    if (!this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, c.currentTime);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, c.currentTime + d);
    g.gain.setValueAtTime(v, c.currentTime); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + d);
    o.connect(g); g.connect(this.master); o.start(); o.stop(c.currentTime + d);
  },
  ruido(d, v = .2, fr = 800) {
    if (!this.ctx) return; const c = this.ctx, n = Math.floor(c.sampleRate * d);
    const b = c.createBuffer(1, n, c.sampleRate), data = b.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = fr; g.gain.value = v;
    s.connect(f); f.connect(g); g.connect(this.master); s.start();
  },
  latido() { this.tono(60, .18, 'sine', .55, 35); setTimeout(() => this.tono(55, .18, 'sine', .35, 32), 170); },
  llanto() {
    if (!this.ctx) return; const c = this.ctx, o = c.createOscillator(), l = c.createOscillator();
    const lg = c.createGain(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(620, c.currentTime);
    o.frequency.linearRampToValueAtTime(900, c.currentTime + .7);
    l.frequency.value = 7; lg.gain.value = 90; l.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(.22, c.currentTime + .1);
    g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + 1.5);
    o.connect(g); g.connect(this.master); o.start(); l.start(); o.stop(c.currentTime + 1.6); l.stop(c.currentTime + 1.6);
  },
  muerte() { this.ruido(.45, .35, 300); this.tono(90, .6, 'sine', .45, 35); },
  crujido() { this.ruido(.5, .16, 1300); this.tono(190, .5, 'sawtooth', .05, 110); },
  paso() { this.tono(140, .06, 'square', .05, 90); },
  ganar() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tono(f, .7, 'triangle', .25), i * 160)); }
};
// Latido que se acelera con la tensión (0 a 1)
let tension = 0, latT = 0;
function latidoTension(dt) {
  latT -= dt;
  if (latT <= 0) { A.latido(); latT = lerp(1.2, .42, clamp(tension, 0, 1)); }
}

/* ---------- 5. El Guardián: objeto animado que rebota en los 4 límites del Canvas ---------- */
const fantasma = { x: 200, y: 160, vx: 140, vy: 105, r: 24, hue: 200, rebotes: 0 };
function moverFantasma(dt, alRebotar) {
  const f = fantasma;
  f.x += f.vx * dt; f.y += f.vy * dt;                // movimiento en los ejes X e Y
  let rebote = false;
  if (f.x - f.r < 0)  { f.x = f.r;     f.vx = Math.abs(f.vx);  rebote = true; }   // límite izquierdo
  if (f.x + f.r > W)  { f.x = W - f.r; f.vx = -Math.abs(f.vx); rebote = true; }   // límite derecho
  if (f.y - f.r < 0)  { f.y = f.r;     f.vy = Math.abs(f.vy);  rebote = true; }   // límite superior
  if (f.y + f.r > H)  { f.y = H - f.r; f.vy = -Math.abs(f.vy); rebote = true; }   // límite inferior
  if (rebote) {
    f.hue = (f.hue + 47) % 360;                      // propiedad visual que cambia dinámicamente
    f.rebotes++;
    if (alRebotar) alRebotar();
  }
}
function dibujarFantasma() {
  const f = fantasma, al = .5 + .25 * Math.sin(t * 3);            // la transparencia también oscila
  ctx.save(); ctx.translate(f.x, f.y);
  const gr = ctx.createRadialGradient(0, -6, 2, 0, 0, f.r * 1.8);
  gr.addColorStop(0, `hsla(${f.hue},90%,85%,${al})`); gr.addColorStop(1, `hsla(${f.hue},90%,55%,0)`);
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, f.r * 1.8, 0, 7); ctx.fill();
  ctx.fillStyle = `hsla(${f.hue},70%,88%,${al + .2})`;
  ctx.beginPath(); ctx.arc(0, -4, f.r, Math.PI, 0);
  for (let i = 0; i <= 4; i++) ctx.lineTo(f.r - i * f.r / 2, f.r * .9 + (i % 2 ? 7 : -2) + Math.sin(t * 6 + i) * 3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#10050a';
  ctx.beginPath(); ctx.ellipse(-8, -6, 3.5, 6, 0, 0, 7); ctx.ellipse(8, -6, 3.5, 6, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 9, 4, 6 + Math.sin(t * 4) * 2, 0, 0, 7); ctx.fill();
  ctx.restore();
}

/* ---------- 6. Dibujo de jugadores (figuras simples) ---------- */
function dibujarJugador(x, y, o) {
  // o = {vivo, n, tu, escala, alfa}
  const e = o.escala || 1; ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  ctx.globalAlpha = o.alfa === undefined ? 1 : o.alfa;
  if (!o.vivo) {
    ctx.strokeStyle = '#b3121f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(9, 9); ctx.moveTo(9, -9); ctx.lineTo(-9, 9); ctx.stroke();
    ctx.restore(); return;
  }
  const resp = Math.sin(t * 2 + (o.n || 0)) * 1.2;                 // respiración
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, 17, 11, 4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = o.tu ? '#f5b700' : '#2a9d8f'; rr(-9, -4 + resp, 18, 21, 5); ctx.fill();
  ctx.fillStyle = '#f2cdb0'; ctx.beginPath(); ctx.arc(0, -11 + resp, 8, 0, 7); ctx.fill();
  if (o.tu) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -11 + resp, 12, 0, 7); ctx.stroke(); }
  ctx.fillStyle = '#fff'; ctx.font = "bold 8px 'Courier New',monospace"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = o.tu ? '#1a1000' : '#04201c';
  ctx.fillText(o.tu ? 'TÚ' : String(o.n + 1).padStart(2, '0'), 0, 7 + resp);
  ctx.restore();
}

/* ---------- 7. HUD (marcador) ---------- */
function hud(titulo, cuenta) {
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, 38);
  texto(titulo, 14, 19, 17, '#ffd166');
  texto('VIVOS: ' + cuenta, W - 14, 19, 18, '#ff6b6b', 'right');
}

/* ---------- 8. Cartas de historia (panel HTML) ---------- */
function carta(titulo, cuerpo, boton, fn) {
  estado = 'carta';
  pT.innerHTML = titulo; pX.innerHTML = cuerpo; pB.textContent = boton;
  pB.onclick = () => { A.init(); panel.classList.remove('visible'); fn(); };
  panel.classList.add('visible');
}
function menuInicio() {
  vivos = 20; juego = 0;
  carta('TRES JUEGOS MORTALES',
    'Despiertas en una casa sin ventanas junto a otras <b>19 personas</b>. Una voz grave anuncia: ' +
    '<i>«Habrá tres juegos. Solo una persona saldrá con vida.»</i><br><br>' +
    'Ratón o teclado según el juego. Pulsa <b>M</b> para silenciar. Usa auriculares y juega a oscuras.',
    'Entrar a la casa', () => carta1());
}
function carta1() {
  carta('JUEGO 1 · DUERME AL BEBÉ',
    'Quedan <b>20 jugadores</b>. En el centro hay una cuna. Si el bebé llora, <b>alguien muere</b>.<br><br>' +
    '• Mantén presionado el clic sobre la cuna y mueve el ratón <b>despacio</b> para arrullarlo.<br>' +
    '• Si te mueves rápido, el bebé se asusta. Cuida también el ruido del Guardián al chocar con las paredes.<br>' +
    '• Llena la barra de <b>SUEÑO</b>. Si llora tres veces, el bebé te encuentra a ti.',
    'Empezar', iniciar1);
}
function carta2() {
  carta('JUEGO 2 · AJEDREZ HUMANO',
    'Solo quedan <b>10 jugadores</b>. El tablero es el piso y ustedes son las piezas.<br><br>' +
    '• Las casillas que parpadean en <b>rojo</b> serán castigadas cuando termine la cuenta regresiva.<br>' +
    '• Haz clic en una casilla vecina (también en diagonal) para moverte <b>una vez por ronda</b>.<br>' +
    '• Son 3 rondas. En total <b>7 jugadores</b> no lo lograrán.',
    'Empezar', iniciar2);
}
function carta3() {
  carta('JUEGO 3 · ESCONDIDAS',
    'Quedan <b>3 jugadores</b>: tú y dos desconocidos. Se apagan las luces. Nadie sale igual que entró.<br><br>' +
    '• Muévete con <b>WASD</b> o las flechas. La linterna apunta hacia el ratón.<br>' +
    '• <b>E</b> para esconderte cerca de un mueble (y para salir). Haz <b>clic</b> en un mueble cercano para buscar a alguien.<br>' +
    '• Quien encuentra a otro, lo elimina. Si te ven a la intemperie, te persiguen.<br>' +
    '• El último con vida es el ganador.',
    'Empezar', iniciar3);
}
function perder(razon, reintento) {
  estado = 'carta'; destello = 1; destelloCol = '200,0,10'; sacudida = 20; A.muerte();
  setTimeout(() => carta('HAS MUERTO', razon + '<br><br>La casa te devuelve al inicio de este juego.', 'Reintentar', reintento), 900);
}

/* =====================================================================
   JUEGO 1 · DUERME AL BEBÉ   (20 -> 10 jugadores)
   ===================================================================== */
let g1 = null;
function iniciar1() {
  vivos = 20; juego = 1; estado = 'juego';
  const pl = [];
  for (let i = 0; i < 20; i++) {                      // 20 jugadores en elipse alrededor de la cuna
    const a = Math.PI / 2 + i / 20 * Math.PI * 2;
    pl.push({ n: i, x: W / 2 + Math.cos(a) * 395, y: H / 2 + 22 + Math.sin(a) * 215, vivo: true, tm: 0 });
  }
  g1 = { pl, t: 0, ruido: 10, sueno: 0, llantos: 0, llanto: 0, crujT: rnd(5, 8), e1: false, e2: false, acunando: false, ang: 0, zs: [] };
  fantasma.x = 200; fantasma.y = 160; fantasma.vx = 140; fantasma.vy = 105; tension = 0;
}
function matarJugadores1(n) {
  const cand = mezclar(g1.pl.filter(p => p.vivo && p.n > 0)).slice(0, n);
  cand.forEach(p => { p.vivo = false; p.tm = 0; vivos--; });
  A.muerte(); sacudida = 14;
}
function llorar1() {
  const g = g1; g.llantos++; g.llanto = 2.2; g.ruido = 45; sacudida = 18; destello = 1; destelloCol = '230,30,40'; A.llanto();
  if (g.llantos >= 3) { perder('El bebé lloró por tercera vez. Los gritos te delataron y el Guardián vino por ti.', iniciar1); return; }
  matarJugadores1(5);
  aviso('El bebé lloró. Cinco jugadores no volverán...', 3);
}
function actualizar1(dt) {
  const g = g1; g.t += dt;
  // Interacción con puntero: arrullar = mantener clic sobre la cuna y mover despacio
  g.acunando = raton.abajo && dist(raton.x, raton.y, W / 2, H / 2 + 10) < 130;
  if (g.acunando) {
    if (raton.vel < 420) { g.ruido -= 16 * dt; if (g.ruido < 55) g.sueno += 4.2 * dt; }
    else if (raton.vel > 650) g.ruido += clamp((raton.vel - 650) / 400, 0, 3) * 30 * dt;   // movimiento brusco
  } else g.ruido += 5 * dt;                                         // si no lo arrullas, se inquieta
  g.ruido = Math.max(0, g.ruido);

  moverFantasma(dt, () => { g.ruido += 6; A.tono(120, .15, 'square', .08); });   // cada rebote hace ruido

  g.crujT -= dt;
  if (g.crujT <= 0) { g.ruido += 22; g.crujT = rnd(6, 9); aviso('*crujido en la puerta*', 1.6); A.crujido(); }
  // Ruidos inevitables de otros jugadores (así la historia llega a 10 sobrevivientes)
  if (g.t > 11 && !g.e1) { g.e1 = true; if (g.llantos < 1) { g.ruido = 100; aviso('Alguien estornudó...', 2); } }
  if (g.t > 22 && !g.e2) { g.e2 = true; if (g.llantos < 2) { g.ruido = 100; aviso('Alguien tosió...', 2); } }
  if (g.ruido >= 100 && estado === 'juego') llorar1();
  g.llanto = Math.max(0, g.llanto - dt);
  g.pl.forEach(p => { if (!p.vivo) p.tm += dt; });
  tension = g.ruido / 100; latidoTension(dt);
  if (g.acunando && g.ruido < 55 && Math.random() < dt * 2) g.zs.push({ x: W / 2 + 30, y: H / 2 - 40, v: 0 });
  g.zs.forEach(z => { z.v += dt; z.x += 14 * dt; z.y -= 30 * dt; });
  g.zs = g.zs.filter(z => z.v < 2);

  if (g.sueno >= 100 && estado === 'juego') {
    while (vivos > 10) matarJugadores1(1);
    A.ganar();
    estado = 'carta';
    setTimeout(() => carta('EL BEBÉ DUERME', 'Silencio. Por fin. Cuentas los pasos que quedan: <b>10 jugadores</b> siguen respirando. ' +
      'Una puerta se abre sola.', 'Pasar al segundo juego', carta2), 700);
  }
}
function dibujar1() {
  const g = g1;
  // Cuarto del bebé
  const fondo = ctx.createLinearGradient(0, 0, 0, H); fondo.addColorStop(0, '#1a1030'); fondo.addColorStop(1, '#0b0716');
  ctx.fillStyle = fondo; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(120,90,170,.12)'; ctx.lineWidth = 8;
  for (let x = 20; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 38); ctx.lineTo(x, H); ctx.stroke(); }
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(W / 2, H / 2 + 22, 300, 170, 0, 0, 7); ctx.fill();
  // Móvil colgante de la cuna
  ctx.strokeStyle = '#8a7ab0'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = t * 1.3 + i * 2.1, mx = W / 2 + Math.cos(a) * 60, my = 92 + Math.sin(a) * 10;
    ctx.beginPath(); ctx.moveTo(W / 2, 40); ctx.lineTo(mx, my); ctx.stroke();
    ctx.fillStyle = ['#ffd166', '#ef476f', '#06d6a0'][i]; ctx.beginPath(); ctx.arc(mx, my + 8, 8, 0, 7); ctx.fill();
  }
  // Jugadores
  g.pl.forEach(p => dibujarJugador(p.x, p.y, { vivo: p.vivo, n: p.n, tu: p.n === 0, alfa: p.vivo ? 1 : Math.max(.25, 1 - p.tm * .25) }));
  // Cuna + bebé (rota con el ratón mientras lo arrullas: propiedad que cambia)
  const tilt = g.acunando ? clamp((raton.x - W / 2) / 500, -.25, .25) : 0;
  g.ang = lerp(g.ang, tilt + Math.sin(t * 2) * .05, .1);
  ctx.save(); ctx.translate(W / 2, H / 2 + 10);
  if (g.llanto > 0) ctx.translate(rnd(-4, 4), rnd(-4, 4));
  ctx.rotate(g.ang);
  ctx.fillStyle = '#3a2418'; rr(-115, -18, 230, 112, 14); ctx.fill();
  ctx.strokeStyle = '#5b3a26'; ctx.lineWidth = 5;
  for (let x = -100; x <= 100; x += 25) { ctx.beginPath(); ctx.moveTo(x, -60); ctx.lineTo(x, -18); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-115, -60); ctx.lineTo(115, -60); ctx.stroke();
  ctx.fillStyle = '#c9a0dc'; rr(-100, 8, 200, 70, 20); ctx.fill();
  ctx.fillStyle = '#f2d0b8'; ctx.beginPath(); ctx.arc(0, -16, 38, 0, 7); ctx.fill();
  const llora = g.llanto > 0, dorm = g.sueno > 8 && g.ruido < 55;
  ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = 3;
  if (llora) {
    ctx.beginPath(); ctx.moveTo(-22, -26); ctx.lineTo(-10, -20); ctx.lineTo(-22, -14); ctx.moveTo(22, -26); ctx.lineTo(10, -20); ctx.lineTo(22, -14); ctx.stroke();
    ctx.fillStyle = '#8b0000'; ctx.beginPath(); ctx.ellipse(0, 4, 14, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(120,190,255,.8)'; ctx.beginPath(); ctx.arc(-26, -4 + (t * 80) % 30, 4, 0, 7); ctx.arc(26, -4 + (t * 80 + 15) % 30, 4, 0, 7); ctx.fill();
  } else {
    ctx.beginPath();
    if (dorm) { ctx.arc(-14, -20, 7, .1, Math.PI - .1); ctx.arc(14, -20, 7, .1, Math.PI - .1); }
    else { ctx.arc(-14, -20, 3, 0, 7); ctx.arc(14, -20, 3, 0, 7); }
    ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 6, .2, Math.PI - .2); ctx.stroke();
  }
  ctx.restore();
  g.zs.forEach(z => { ctx.globalAlpha = 1 - z.v / 2; texto('z', z.x, z.y, 18 + z.v * 10, '#bde0fe'); ctx.globalAlpha = 1; });
  dibujarFantasma();
  // Oscuridad que se cierra cuando sube el ruido
  const osc = ctx.createRadialGradient(W / 2, H / 2, 140, W / 2, H / 2, 620);
  osc.addColorStop(0, 'rgba(0,0,0,0)'); osc.addColorStop(1, `rgba(20,0,5,${.55 + g.ruido / 100 * .35})`);
  ctx.fillStyle = osc; ctx.fillRect(0, 0, W, H);
  // HUD + barras
  hud('JUEGO 1/3 · DUERME AL BEBÉ', vivos);
  barra(W / 2 - 330, 52, 300, 'RUIDO', g.ruido, g.ruido > 70 ? '#ff3b3b' : '#ff9f1c');
  barra(W / 2 + 30, 52, 300, 'SUEÑO', g.sueno, '#8ecae6');
  texto(g.acunando ? 'Arrullando… despacio…' : 'Mantén el clic sobre la cuna y mueve el ratón DESPACIO', W / 2, H - 16, 15, '#c7b9e6', 'center');
}
function barra(x, y, w, nombre, val, col) {
  texto(nombre, x, y + 8, 13, '#fff');
  ctx.fillStyle = 'rgba(255,255,255,.15)'; rr(x + 60, y, w - 60, 16, 8); ctx.fill();
  ctx.fillStyle = col; rr(x + 60, y, Math.max(0, (w - 60) * clamp(val, 0, 100) / 100), 16, 8); ctx.fill();
}

/* =====================================================================
   JUEGO 2 · AJEDREZ HUMANO   (10 -> 3 jugadores)
   ===================================================================== */
let g2 = null;
const T2 = 64, BX = (W - 512) / 2, BY = 56;
const celda = (c, f) => ({ x: BX + c * T2 + T2 / 2, y: BY + f * T2 + T2 / 2 });
function iniciar2() {
  vivos = 10; juego = 2; estado = 'juego';
  const usadas = new Set(), libre = () => { let c, f; do { c = Math.floor(Math.random() * 8); f = Math.floor(Math.random() * 8); } while (usadas.has(c + ',' + f)); usadas.add(c + ',' + f); return [c, f]; };
  const [pc, pf] = libre(); let p = celda(pc, pf);
  const jug = { c: pc, f: pf, x: p.x, y: p.y, vivo: true };
  const npcs = [];
  for (let i = 1; i < 10; i++) { const [c, f] = libre(); p = celda(c, f); npcs.push({ n: i, c, f, x: p.x, y: p.y, tc: c, tf: f, vivo: true, tm: 0 }); }
  g2 = { jug, npcs, ronda: 0, fase: 'mover', tf: 0, marc: [], vict: [], movido: false, cuota: [3, 2, 2], reina: { x: W / 2, y: -40 }, idx: -1 };
  barajarNPC(); fantasma.vx = 120; fantasma.vy = -90; tension = .2;
}
const dentro = (c, f) => c >= 0 && c < 8 && f >= 0 && f < 8;
function ocupada(c, f) { return g2.npcs.some(n => n.vivo && n.c === c && n.f === f); }
function vecinosLibres(c, f, marc) {
  let k = 0;
  for (let dc = -1; dc <= 1; dc++) for (let df = -1; df <= 1; df++) {
    if (!dc && !df) continue; const cc = c + dc, ff = f + df;
    if (dentro(cc, ff) && !ocupada(cc, ff) && !(marc && marc.includes(cc + ',' + ff))) k++;
  }
  return k;
}
function barajarNPC() {                                // los demás jugadores cambian de casilla
  const g = g2, vivosNpc = g.npcs.filter(n => n.vivo);
  for (let intento = 0; intento < 200; intento++) {
    const usadas = new Set([g.jug.c + ',' + g.jug.f]), nuevas = [];
    for (const n of vivosNpc) { let c, f; do { c = Math.floor(Math.random() * 8); f = Math.floor(Math.random() * 8); } while (usadas.has(c + ',' + f)); usadas.add(c + ',' + f); nuevas.push([c, f]); }
    vivosNpc.forEach((n, i) => { n.tc = nuevas[i][0]; n.tf = nuevas[i][1]; });
    // comprobar que el jugador tenga al menos 3 casillas vecinas libres
    let k = 0;
    for (let dc = -1; dc <= 1; dc++) for (let df = -1; df <= 1; df++) { if (!dc && !df) continue; const cc = g.jug.c + dc, ff = g.jug.f + df; if (dentro(cc, ff) && !usadas.has(cc + ',' + ff)) k++; }
    if (k >= 3) break;
  }
  g.fase = 'mover'; g.tf = 0;
}
function calcularMarcas() {
  const g = g2, vivosNpc = mezclar(g.npcs.filter(n => n.vivo));
  g.vict = vivosNpc.slice(0, g.cuota[g.ronda]);
  const marc = g.vict.map(n => n.c + ',' + n.f);
  if (g.ronda === 0 || Math.random() < .5) marc.push(g.jug.c + ',' + g.jug.f);   // a veces te toca moverte
  const extras = [];
  for (let i = 0; i < 40 && extras.length < 2; i++) {
    const c = Math.floor(Math.random() * 8), f = Math.floor(Math.random() * 8), k = c + ',' + f;
    if (!ocupada(c, f) && !(c === g.jug.c && f === g.jug.f) && !marc.includes(k) && !extras.includes(k)) extras.push(k);
  }
  g.marc = marc.concat(extras);
  while (vecinosLibres(g.jug.c, g.jug.f, g.marc) < 2 && extras.length) { const x = extras.pop(); g.marc = g.marc.filter(k => k !== x); }
  g.movido = false; g.fase = 'aviso'; g.tf = 0; g.dur = g.ronda === 0 ? 8 : 6;
  g.orden = mezclar(g.marc.slice());
}
function actualizar2(dt) {
  const g = g2; g.tf += dt;
  moverFantasma(dt);
  [g.jug, ...g.npcs].forEach(p => { const c = celda(p.c, p.f); p.x = lerp(p.x, c.x, .18); p.y = lerp(p.y, c.y, .18); });
  g.npcs.forEach(n => { if (!n.vivo) n.tm += dt; });
  if (g.fase === 'mover') {
    g.npcs.forEach(n => { if (n.vivo) { n.c = n.tc; n.f = n.tf; } });
    if (g.tf > 1.4) calcularMarcas();
  } else if (g.fase === 'aviso') {
    tension = lerp(.3, 1, g.tf / g.dur);
    if (g.tf > g.dur) { g.fase = 'ejec'; g.tf = 0; g.idx = -1; }
  } else if (g.fase === 'ejec') {
    const paso = .45, i = Math.floor(g.tf / paso);
    const n = g.orden.length;
    if (i < n) {
      const [c, f] = g.orden[i].split(',').map(Number), p = celda(c, f);
      g.reina.x = lerp(g.reina.x, p.x, .25); g.reina.y = lerp(g.reina.y, p.y - 20, .25);
      if (i !== g.idx && g.tf - i * paso > .22) {          // la reina golpea la casilla
        g.idx = i; destello = .5; destelloCol = '200,0,10'; sacudida = 9; A.ruido(.25, .3, 250);
        if (g.jug.c === c && g.jug.f === f && estado === 'juego') { perder('La Reina Negra te capturó en la casilla marcada. No te moviste a tiempo.', iniciar2); return; }
        g.npcs.forEach(v => { if (v.vivo && v.c === c && v.f === f) { v.vivo = false; v.tm = 0; vivos--; A.muerte(); } });
      }
    } else if (g.tf > n * paso + .9) {
      g.ronda++; g.reina.y = lerp(g.reina.y, -60, 1);
      if (g.ronda >= 3) {
        while (vivos > 3) { const v = g.npcs.find(x => x.vivo); v.vivo = false; vivos--; }
        A.ganar(); estado = 'carta';
        setTimeout(() => carta('JAQUE MATE', 'El tablero queda en silencio. Solo quedan <b>3 jugadores</b> en pie. ' +
          'Las luces se apagan una por una.', 'Pasar al tercer juego', carta3), 800);
      } else barajarNPC();
    }
  }
  latidoTension(dt);
}
function dibujarPieza(x, y, col, tu, vivo, n, tm) {
  if (!vivo) { ctx.globalAlpha = Math.max(0, .8 - tm * .4); dibujarJugador(x, y, { vivo: false }); ctx.globalAlpha = 1; return; }
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(0, 20, 18, 6, 0, 0, 7); ctx.fill();
  if (tu) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 18; }
  ctx.fillStyle = col; ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-16, 20); ctx.lineTo(-9, -2); ctx.lineTo(9, -2); ctx.lineTo(16, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -11, 10, 0, 7); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0; ctx.fillStyle = tu ? '#1a1000' : '#222'; ctx.font = "bold 10px 'Courier New',monospace"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(tu ? 'TÚ' : String(n + 1).padStart(2, '0'), 0, 10);
  ctx.restore();
}
function dibujar2() {
  const g = g2;
  ctx.fillStyle = '#0a0508'; ctx.fillRect(0, 0, W, H);
  // Tablero
  for (let f = 0; f < 8; f++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (c + f) % 2 ? '#2b1b1b' : '#d9cdb8'; ctx.fillRect(BX + c * T2, BY + f * T2, T2, T2);
  }
  ctx.strokeStyle = '#5a0a14'; ctx.lineWidth = 6; ctx.strokeRect(BX - 3, BY - 3, 512 + 6, 512 + 6);
  // Casillas marcadas: parpadean más rápido al acercarse el final
  if (g.fase === 'aviso') {
    const rap = 4 + 10 * (g.tf / g.dur), al = .35 + .3 * Math.abs(Math.sin(t * rap));
    g.marc.forEach(k => {
      const [c, f] = k.split(',').map(Number);
      ctx.fillStyle = `rgba(220,20,40,${al})`; ctx.fillRect(BX + c * T2, BY + f * T2, T2, T2);
      ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 3; ctx.strokeRect(BX + c * T2 + 4, BY + f * T2 + 4, T2 - 8, T2 - 8);
    });
    // casillas a las que puedes moverte
    if (!g.movido) for (let dc = -1; dc <= 1; dc++) for (let df = -1; df <= 1; df++) {
      const c = g.jug.c + dc, f = g.jug.f + df;
      if ((dc || df) && dentro(c, f) && !ocupada(c, f)) { ctx.strokeStyle = 'rgba(255,209,102,.75)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.strokeRect(BX + c * T2 + 3, BY + f * T2 + 3, T2 - 6, T2 - 6); ctx.setLineDash([]); }
    }
  }
  if (g.fase === 'ejec') g.orden.slice(0, Math.max(0, g.idx + 1)).forEach(k => {
    const [c, f] = k.split(',').map(Number); ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(BX + c * T2, BY + f * T2, T2, T2);
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(BX + c * T2 + 10, BY + f * T2 + 10); ctx.lineTo(BX + (c + 1) * T2 - 10, BY + (f + 1) * T2 - 10); ctx.moveTo(BX + (c + 1) * T2 - 10, BY + f * T2 + 10); ctx.lineTo(BX + c * T2 + 10, BY + (f + 1) * T2 - 10); ctx.stroke();
  });
  // Piezas (ordenadas por y para dar profundidad)
  [...g.npcs.map(n => ({ x: n.x, y: n.y, col: '#cfd3dd', tu: false, vivo: n.vivo, n: n.n, tm: n.tm })), { x: g.jug.x, y: g.jug.y, col: '#f5b700', tu: true, vivo: true, n: 0, tm: 0 }]
    .sort((a, b) => a.y - b.y).forEach(p => dibujarPieza(p.x, p.y, p.col, p.tu, p.vivo, p.n, p.tm));
  // Reina Negra
  if (g.fase === 'ejec' && g.idx >= 0) {
    const q = g.reina; ctx.save(); ctx.translate(q.x, q.y); ctx.shadowColor = '#e63946'; ctx.shadowBlur = 20;
    ctx.fillStyle = '#050505'; ctx.strokeStyle = '#e63946'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-18, 24); ctx.lineTo(-14, -2); ctx.lineTo(-22, -22); ctx.lineTo(-10, -10); ctx.lineTo(-5, -28); ctx.lineTo(0, -10); ctx.lineTo(5, -28); ctx.lineTo(10, -10); ctx.lineTo(22, -22); ctx.lineTo(14, -2); ctx.lineTo(18, 24); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  dibujarFantasma();
  hud('JUEGO 2/3 · AJEDREZ HUMANO', vivos);
  texto('RONDA ' + Math.min(g.ronda + 1, 3) + ' / 3', 110, 90, 16, '#ffd166');
  if (g.fase === 'aviso') {
    const rest = Math.max(0, g.dur - g.tf);
    texto(rest.toFixed(1), 110, 130, 44, rest < 2 ? '#ff3b3b' : '#fff', 'center');
    texto(g.movido ? 'Ya te moviste' : 'Clic en una casilla vecina', 110, 175, 12, '#c7b9e6', 'center');
    texto('La casilla roja = muerte', W - 90, 90, 12, '#ff6b6b', 'center');
  }
  if (g.fase === 'ejec') texto('LA REINA NEGRA JUEGA…', W - 90, 90, 13, '#ff6b6b', 'center');
}
function clic2(x, y) {
  const g = g2; if (!g || g.fase !== 'aviso' || g.movido) return;
  const c = Math.floor((x - BX) / T2), f = Math.floor((y - BY) / T2);
  if (!dentro(c, f) || (c === g.jug.c && f === g.jug.f)) return;
  if (Math.abs(c - g.jug.c) > 1 || Math.abs(f - g.jug.f) > 1 || ocupada(c, f)) { aviso('Solo una casilla vecina libre', 1.2); return; }
  g.jug.c = c; g.jug.f = f; g.movido = true; A.paso();
}

/* =====================================================================
   JUEGO 3 · ESCONDIDAS   (3 jugadores -> 1 sobreviviente)
   ===================================================================== */
let g3 = null;
const MUEBLES = [
  { n: 'Armario', x: 50,  y: 90,  w: 90,  h: 140, c: '#4a2f1c' },
  { n: 'Cama',    x: 380, y: 70,  w: 180, h: 100, c: '#5b2a3c' },
  { n: 'Cortina', x: 810, y: 90,  w: 90,  h: 140, c: '#6b1f2a' },
  { n: 'Cajas',   x: 110, y: 410, w: 120, h: 80,  c: '#6b4a2a' },
  { n: 'Piano',   x: 410, y: 410, w: 180, h: 90,  c: '#17171d' },
  { n: 'Reloj',   x: 810, y: 380, w: 80,  h: 150, c: '#3b3326' }
];
const centroM = i => ({ x: MUEBLES[i].x + MUEBLES[i].w / 2, y: MUEBLES[i].y + MUEBLES[i].h / 2 });
const frenteM = i => ({ x: MUEBLES[i].x + MUEBLES[i].w / 2, y: MUEBLES[i].y + MUEBLES[i].h + 24 });
function iniciar3() {
  vivos = 3; juego = 3; estado = 'juego';
  const ids = mezclar([0, 1, 2, 3, 4, 5]);
  g3 = {
    t: 0, cd: 0, soplos: [], sopT: 0,
    p: { x: W / 2, y: H / 2 + 30, spot: null, vivo: true, tipo: 'tu' },
    bots: [
      { id: 1, x: 150, y: 300, spot: null, vivo: true, tipo: 'bot', estado: 'esconder', obj: ids[0], espera: 0, vel: 150, revisa: 0, agarre: 0, presa: null },
      { id: 2, x: 810, y: 300, spot: null, vivo: true, tipo: 'bot', estado: 'esconder', obj: ids[1], espera: 0, vel: 145, revisa: 0, agarre: 0, presa: null }
    ]
  };
  fantasma.vx = 100; fantasma.vy = 80; tension = .2;
  aviso('Las luces se apagan… escóndete (E)', 3);
}
const entes3 = () => [g3.p, ...g3.bots];
const ocupante = (i, excepto) => entes3().find(e => e.vivo && e.spot === i && e !== excepto);
function matar3(v, k) {
  v.vivo = false; v.spot = null; vivos--; A.muerte(); sacudida = 12; destello = .6; destelloCol = '200,0,10';
  if (v === g3.p) { perder('Alguien te encontró entre la oscuridad. Los pasos se detienen frente a ti.', iniciar3); return; }
  aviso(k === g3.p ? 'Encontraste a alguien. Ya no respira.' : 'Escuchas un grito a lo lejos…', 2.5);
  if (!g3.bots.some(b => b.vivo) && g3.p.vivo && estado === 'juego') ganar3();
}
function ganar3() {
  estado = 'carta'; A.ganar();
  setTimeout(() => carta('ERES LA ÚNICA PERSONA CON VIDA',
    'Las luces se encienden. Los otros dos jugadores no se levantan. Una voz aplaude lentamente:<br>' +
    '<i>«Felicidades. Eres la sobreviviente.»</i><br><br><b>1 / 20 sobrevivió.</b>', 'Jugar de nuevo', menuInicio), 900);
}
function mover3(b, tx, ty, dt) {
  const d = dist(b.x, b.y, tx, ty); if (d < 5) return true;
  b.x += (tx - b.x) / d * Math.min(d, b.vel * dt); b.y += (ty - b.y) / d * Math.min(d, b.vel * dt); return false;
}
function spotLibre(b) {
  const prohibidos = new Set(g3.bots.filter(o => o !== b && o.vivo).map(o => o.obj));
  const l = [0, 1, 2, 3, 4, 5].filter(i => !ocupante(i) && !prohibidos.has(i)); return l.length ? pick(l) : 0;
}
function elegirBusqueda(b) { const l = [0, 1, 2, 3, 4, 5].filter(i => i !== b.obj); return pick(l); }
function actualizarBot(b, dt) {
  if (!b.vivo) return; const g = g3;
  // Si ve a alguien a la intemperie, lo persigue (después de los primeros segundos)
  if (g.t > 6 && (b.estado === 'buscar' || b.estado === 'esconder')) {
    const objetivo = entes3().find(e => e !== b && e.vivo && e.spot === null && dist(b.x, b.y, e.x, e.y) < 150);
    if (objetivo) { b.estado = 'perseguir'; b.presa = objetivo; b.agarre = 0; }
  }
  if (b.estado === 'esconder') {
    const f = frenteM(b.obj);
    if (mover3(b, f.x, f.y, dt)) {
      if (ocupante(b.obj)) b.obj = spotLibre(b);
      else { b.spot = b.obj; const c = centroM(b.obj); b.x = c.x; b.y = c.y; b.estado = 'oculto'; b.espera = rnd(5, 9); }
    }
  } else if (b.estado === 'oculto') {
    b.espera -= dt;
    if (b.espera <= 0) { const f = frenteM(b.spot); b.spot = null; b.x = f.x; b.y = f.y; b.estado = 'buscar'; b.obj = elegirBusqueda(b); b.revisa = 0; }
  } else if (b.estado === 'buscar') {
    const f = frenteM(b.obj);
    if (mover3(b, f.x, f.y, dt)) {
      b.revisa += dt;
      if (b.revisa > .9) {
        const oc = ocupante(b.obj, b); b.revisa = 0;
        if (oc) matar3(oc, b);
        if (!b.vivo) return;
        if (Math.random() < .25) { b.estado = 'esconder'; b.obj = spotLibre(b); } else b.obj = elegirBusqueda(b);
      }
    }
  } else if (b.estado === 'perseguir') {
    const p = b.presa;
    if (!p.vivo || p.spot !== null || dist(b.x, b.y, p.x, p.y) > 260) { b.estado = 'buscar'; b.obj = elegirBusqueda(b); b.revisa = 0; return; }
    mover3(b, p.x, p.y, dt * 1.15);
    if (dist(b.x, b.y, p.x, p.y) < 30) { b.agarre += dt; if (b.agarre > .45) { matar3(p, b); b.estado = 'buscar'; b.obj = elegirBusqueda(b); } } else b.agarre = 0;
  }
}
function actualizar3(dt) {
  const g = g3, p = g.p; g.t += dt; g.cd = Math.max(0, g.cd - dt);
  moverFantasma(dt);
  // Movimiento del jugador (ejes X e Y) con límites en los cuatro bordes del Canvas
  if (p.vivo && p.spot === null) {
    let dx = 0, dy = 0;
    if (teclas['arrowleft'] || teclas['a']) dx -= 1; if (teclas['arrowright'] || teclas['d']) dx += 1;
    if (teclas['arrowup'] || teclas['w']) dy -= 1;   if (teclas['arrowdown'] || teclas['s']) dy += 1;
    if (dx || dy) { const n = Math.hypot(dx, dy); p.x += dx / n * 200 * dt; p.y += dy / n * 200 * dt; if (Math.random() < dt * 5) A.paso(); }
    p.x = clamp(p.x, 14, W - 14); p.y = clamp(p.y, 50, H - 14);
  }
  g.bots.forEach(b => actualizarBot(b, dt));
  if (estado !== 'juego') return;
  // Pistas: respiración cerca de los muebles donde alguien se esconde
  g.sopT -= dt;
  if (g.sopT <= 0 && p.spot === null) {
    g.sopT = .7;
    g.bots.forEach(b => { if (b.vivo && b.spot !== null) { const c = centroM(b.spot); if (dist(p.x, p.y, c.x, c.y) < 170) g.soplos.push({ x: c.x + rnd(-20, 20), y: c.y + rnd(-10, 20), v: 0 }); } });
  }
  g.soplos.forEach(s => { s.v += dt; s.y -= 18 * dt; }); g.soplos = g.soplos.filter(s => s.v < 1.6);
  const vivosB = g.bots.filter(b => b.vivo);
  const dmin = vivosB.length ? Math.min(...vivosB.map(b => dist(p.x, p.y, b.x, b.y))) : 999;
  tension = clamp(1 - dmin / 420, 0, 1); latidoTension(dt);
}
function dibujar3() {
  const g = g3, p = g.p;
  // Cuarto
  ctx.fillStyle = '#1b1410'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
  for (let y = 40; y < H; y += 38) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  MUEBLES.forEach((m, i) => {
    ctx.fillStyle = m.c; rr(m.x, m.y, m.w, m.h, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; rr(m.x + 6, m.y + 6, m.w - 12, m.h - 12, 5); ctx.stroke();
    texto(m.n, m.x + m.w / 2, m.y + m.h + 10, 11, 'rgba(255,255,255,.45)', 'center');
  });
  g.soplos.forEach(s => { ctx.fillStyle = `rgba(200,220,255,${.5 * (1 - s.v / 1.6)})`; ctx.beginPath(); ctx.arc(s.x, s.y, 4 + s.v * 6, 0, 7); ctx.fill(); });
  // Cuerpos y bots visibles
  g.bots.forEach(b => { if (!b.vivo) dibujarJugador(b.x, b.y, { vivo: false }); else if (b.spot === null) dibujarJugador(b.x, b.y, { vivo: true, n: b.id + 1 }); });
  if (!p.vivo) dibujarJugador(p.x, p.y, { vivo: false });
  else if (p.spot === null) dibujarJugador(p.x, p.y, { vivo: true, n: 0, tu: true });
  else { const c = centroM(p.spot); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(c.x - 8, c.y, 3, 5, 0, 0, 7); ctx.ellipse(c.x + 8, c.y, 3, 5, 0, 0, 7); ctx.fill(); }
  dibujarFantasma();
  // Oscuridad: capa negra con un agujero de luz (linterna hacia el ratón)
  if (!dibujar3.oc) { dibujar3.oc = document.createElement('canvas'); dibujar3.oc.width = W; dibujar3.oc.height = H; }
  const o = dibujar3.oc.getContext('2d');
  o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, H); o.fillStyle = 'rgba(3,1,6,.95)'; o.fillRect(0, 0, W, H);
  o.globalCompositeOperation = 'destination-out';
  const lx = p.spot === null ? p.x : centroM(p.spot).x, ly = p.spot === null ? p.y : centroM(p.spot).y;
  const rad = p.spot === null ? 150 + Math.sin(t * 9) * 3 : 60;
  let gr = o.createRadialGradient(lx, ly, 5, lx, ly, rad); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  o.fillStyle = gr; o.beginPath(); o.arc(lx, ly, rad, 0, 7); o.fill();
  if (p.spot === null && p.vivo) {
    const a = Math.atan2(raton.y - ly, raton.x - lx);
    gr = o.createRadialGradient(lx, ly, 10, lx, ly, 330); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = gr; o.beginPath(); o.moveTo(lx, ly); o.arc(lx, ly, 330, a - .38, a + .38); o.closePath(); o.fill();
  }
  ctx.drawImage(dibujar3.oc, 0, 0);
  hud('JUEGO 3/3 · ESCONDIDAS', vivos);
  const cerca = p.spot === null ? MUEBLES.findIndex((m, i) => dist(p.x, p.y, centroM(i).x, centroM(i).y) < 120) : -1;
  const ayuda = p.spot !== null ? 'Escondido. Pulsa E para salir.' : (cerca >= 0 ? `E: esconderte · Clic en ${MUEBLES[cerca].n}: buscar` : 'WASD/Flechas: moverte · Linterna: ratón · Clic: buscar/atacar');
  texto(ayuda, W / 2, H - 16, 15, '#c7b9e6', 'center');
}
function alTeclaE() {
  if (estado !== 'juego' || juego !== 3 || !g3 || !g3.p.vivo) return; const p = g3.p;
  if (p.spot !== null) { const f = frenteM(p.spot); p.spot = null; p.x = f.x; p.y = f.y; A.crujido(); return; }
  let mejor = -1, md = 130;
  MUEBLES.forEach((m, i) => { const d = dist(p.x, p.y, centroM(i).x, centroM(i).y); if (d < md && !ocupante(i)) { md = d; mejor = i; } });
  if (mejor >= 0) { p.spot = mejor; const c = centroM(mejor); p.x = c.x; p.y = c.y; A.crujido(); } else aviso('No hay dónde esconderse aquí', 1.2);
}
function clic3(x, y) {
  const g = g3, p = g.p; if (!p.vivo || p.spot !== null || g.cd > 0) return;
  // 1) atacar a alguien visible y cercano
  const b = g.bots.find(b => b.vivo && b.spot === null && dist(x, y, b.x, b.y) < 50 && dist(p.x, p.y, b.x, b.y) < 95);
  if (b && g.t > 3) { matar3(b, p); g.cd = .6; return; }
  // 2) buscar dentro de un mueble cercano
  const i = MUEBLES.findIndex((m, k) => x > m.x - 20 && x < m.x + m.w + 20 && y > m.y - 20 && y < m.y + m.h + 40 && dist(p.x, p.y, centroM(k).x, centroM(k).y) < 140);
  if (i >= 0) {
    g.cd = .7; const oc = ocupante(i, p);
    if (oc) matar3(oc, p); else { aviso('Vacío… ' + MUEBLES[i].n + ' no esconde a nadie', 1.5); A.crujido(); }
  }
}
function alClic(x, y) {
  if (estado !== 'juego') return;
  if (juego === 2) clic2(x, y); else if (juego === 3) clic3(x, y);
}

/* =====================================================================
   BUCLE PRINCIPAL (requestAnimationFrame)
   ===================================================================== */
function fondoMenu(dt) {
  const gr = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, 650); gr.addColorStop(0, '#2a0c14'); gr.addColorStop(1, '#050205');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); moverFantasma(dt); dibujarFantasma();
}
let ultimo = performance.now();
function bucle(ahora) {
  const dt = Math.min(.05, (ahora - ultimo) / 1000); ultimo = ahora; t += dt;
  const v = dist(raton.x, raton.y, raton._px, raton._py) / Math.max(dt, .001);
  raton.vel = lerp(raton.vel, v, .3); raton._px = raton.x; raton._py = raton.y;
  ctx.save();
  if (sacudida > 0) { ctx.translate(rnd(-sacudida, sacudida), rnd(-sacudida, sacudida)); sacudida = Math.max(0, sacudida - 60 * dt); }
  if (estado === 'juego') {
    if (juego === 1 && g1) { actualizar1(dt); dibujar1(); }
    else if (juego === 2 && g2) { actualizar2(dt); if (g2) dibujar2(); }
    else if (juego === 3 && g3) { actualizar3(dt); dibujar3(); }
  } else if (juego === 1 && g1) dibujar1();
  else if (juego === 2 && g2) dibujar2();
  else if (juego === 3 && g3) dibujar3();
  else fondoMenu(dt);
  ctx.restore();
  if (destello > 0) { ctx.fillStyle = `rgba(${destelloCol},${destello * .45})`; ctx.fillRect(0, 0, W, H); destello = Math.max(0, destello - 1.6 * dt); }
  if (mensajeT > 0 && estado === 'juego') {
    mensajeT -= dt; ctx.globalAlpha = Math.min(1, mensajeT); texto(mensaje, W / 2, H - 52, 20, '#fff', 'center'); ctx.globalAlpha = 1;
  }
  // viñeta de terror
  const vg = ctx.createRadialGradient(W / 2, H / 2, 280, W / 2, H / 2, 640); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  requestAnimationFrame(bucle);
}
menuInicio();
requestAnimationFrame(bucle);