/* Web de la boda de Elena y Alejandro: portada, huellas de baile, canción, música y detalles.
   La confirmación está en confirmar.js y el lienzo de la portada en porton.js.
   data-muestra en <html> = versión de muestra (no habla con la hoja de Google). Al publicarla de verdad, se quita. */
(function () {
  'use strict';
  var d = document, raiz = d.documentElement;
  var $ = function (id) { return d.getElementById(id); };
  var quieto = raiz.classList.contains('quieto');
  var muestra = raiz.hasAttribute('data-muestra');
  var entre = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var suave = function (k) { k = entre(k, 0, 1); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  var alPasar = [];                                   // lo que se recalcula al desplazarse
  var pedido = 0;
  function pasa() { if (!pedido) pedido = requestAnimationFrame(function () { pedido = 0; for (var i = 0; i < alPasar.length; i++) alPasar[i](); }); }
  addEventListener('scroll', pasa, { passive: true });

  /* ===== Portada: la acuarela se pinta, el portón se abre y se entra en el vídeo ===== */
  var entrada = $('inicio'), escena = $('escena'), lienzo = $('lienzo'), playa = $('playa'), cartel = $('cartel'), cuando = $('cuando');
  var rotulo = cartel.querySelector('.rotulo'), nombres = cartel.querySelector('.nombres'), RN = 0.15, mono = escena.querySelector('.mono'), lamina = $('lamina').querySelector('img');
  var REG = { m: [213, 1253, -420, 1189], d: [-240, 1725, -160, 1189] };
  var ancha = matchMedia('(min-aspect-ratio: 1/1)');
  var W = 0, H = 0, Hv = 0, C0 = { x: 733, y: 560, s: 1 }, C1 = { x: 733, y: 640, s: 2 }, caja = { w: 1, h: 1, x: 733, y: 636, k: 0.8 };
  var P = null, avance = 0, meta = 0, corre = 0, lista = false;

  // ¿cabe la pantalla entera dentro del arco con esta escala?
  function dentroDelArco(s) {
    var a = W / 2 / s + 4, y = 868 - H / s;
    if (a > 212) return false;
    if (y >= 562) return true;
    return Math.pow(a / 217, 2) + Math.pow((562 - y) / 160.5, 2) < 0.965;
  }
  function encuadra() {
    W = escena.clientWidth; H = escena.clientHeight; Hv = Math.min(H, $('medida').offsetHeight || H);   // H: pantalla entera · Hv: lo que se ve al llegar
    var v = !ancha.matches;
    escena.classList.toggle('vertical', v);
    var top = v ? (Hv < 640 ? 66 : 74) : Math.max(10, Hv * 0.03);
    escena.style.setProperty('--rt', top + 'px');
    var pieArco = Hv - cuando.offsetHeight - (v ? (Hv < 600 ? 14 : Math.round(Hv * 0.052)) : Hv < 480 ? 10 : 34), nw;
    var sMin = v ? Math.max(W / 1000, pieArco / 1290) : W / 2700;      // la lámina tiene que llegar a los bordes de la pantalla
    if (v) nw = Math.min(W - 44, 560);
    else {                                             // en horizontal, los nombres caben justo entre las dos torres
      var sobreNombres = rotulo.offsetHeight - nombres.offsetHeight;
      nw = 770 * Math.min((pieArco - top - sobreNombres) / (677 + 770 * RN), W / 1180);
    }
    escena.style.setProperty('--nw', nw + 'px');
    if (v) {
      var sobra = top + rotulo.offsetHeight - (pieArco - 677 * sMin + 4);      // los nombres acaban donde empieza la corona
      if (sobra > 0) { nw = Math.max(Hv < 600 ? 190 : 210, nw - sobra / 0.46); escena.style.setProperty('--nw', nw + 'px'); }
    }
    var bajoNombres = top + rotulo.offsetHeight;
    var s = (pieArco - bajoNombres + (v ? 2 : 6)) / 677;
    var r = REG[v ? 'm' : 'd'];
    s = entre(s, sMin, v ? Math.max(sMin, W * 0.95 / 452) : 9);
    C0 = { x: 733, y: 873 - (pieArco - H / 2) / s, s: s };
    if (v) {
      var z = Math.max(W / 430, H / 472); while (!dentroDelArco(z) && z < 12) z *= 1.02;
      C1 = { x: 733, y: 868 - H / 2 / z, s: z };
      caja = { w: W, h: H, x: 733, y: C1.y, k: Math.min(1, 1.06 * 452 * s / W) };
    } else {
      z = H * 0.985 / 473;
      C1 = { x: 733, y: 637, s: z };
      caja = { w: 456 * z, h: 478 * z, x: 731, y: 636, k: Math.max(0.7, 1.05 * s / z) };
    }
    if (!playa.classList.contains('suelta')) { playa.style.width = caja.w + 'px'; playa.style.height = caja.h + 'px'; }
    // la lámina fija, colocada igual que el lienzo
    escena.style.setProperty('--lw', (r[1] - r[0]) * s + 'px');
    escena.style.setProperty('--lx', W / 2 + (r[0] - C0.x) * s + 'px');
    escena.style.setProperty('--ly', H / 2 + (r[2] - C0.y) * s + 'px');
    if (P) {
      talla(); coloca();
    }
  }
  var calidad = 1;                                    // baja sola si el móvil no llega a pintar con soltura
  function talla() { var q = Math.min(devicePixelRatio || 1, 2); P.talla(W, H, Math.min(q, Math.sqrt(3.6e6 / (W * H))) * calidad); }
  // coloca cámara, puertas, vídeo y letras según lo avanzado (0 = portada, 1 = dentro)
  function coloca() {
    var p = avance * 0.7;                              // ritmo de las puertas y las letras
    var e = entra((avance - 0.08) / 0.92);             // la cámara no frena al llegar: enlaza con el scroll y la página sigue bajando sin parones
    var s = C0.s * Math.pow(C1.s / C0.s, e);
    var w = Math.abs(C1.s - C0.s) < 1e-4 ? e : (1 / C0.s - 1 / s) / (1 / C0.s - 1 / C1.s);
    var x = C0.x + (C1.x - C0.x) * w, y = C0.y + (C1.y - C0.y) * w;
    var g = 1.66 * suave((p - 0.015) / 0.5);
    P.camara(x, y, s).abre(g).dibuja();
    escena.classList.toggle('abierta', g > 0.001);
    if (g > 0.001) {
      var k = caja.k + (1 - caja.k) * e, qx = W / 2 + (caja.x - x) * s, qy = H / 2 + (caja.y - y) * s;
      // el vídeo siempre tapa todo el hueco del arco que se ve en pantalla
      var sube = Math.max(0, H / 2 + (400 - y) * s), baja = Math.min(H, H / 2 + (874 - y) * s);
      k = Math.max(k, Math.min(W, 466 * s) / caja.w, 2 * Math.max(qy - sube, baja - qy) / caja.h);
      playa.style.transform = 'translate(' + (qx - k * caja.w / 2).toFixed(2) + 'px,' + (qy - k * caja.h / 2).toFixed(2) + 'px) scale(' + k.toFixed(4) + ')';
    }
    var z = s / C0.s, tx = W / 2 * (1 - z) + (C0.x - x) * s, ty = H / 2 * (1 - z) + (C0.y - y) * s, a = 1 - entre((p - 0.10) / 0.2, 0, 1);
    var t = 'translate(' + tx.toFixed(2) + 'px,' + (ty - p * H * 0.12).toFixed(2) + 'px) scale(' + z.toFixed(4) + ')';
    cartel.style.transform = t; cartel.style.opacity = a;
    cuando.style.opacity = 1 - entre((p - 0.02) / 0.12, 0, 1); cuando.style.transform = 'translateY(' + (p * H * 0.5).toFixed(1) + 'px)';
    cuando.style.visibility = p > 0.15 ? 'hidden' : ''; mono.style.opacity = a;
    escena.classList.toggle('dentro', p > 0.12);        // en cuanto se va «Desliza para entrar» sale «Sigue deslizando», y se queda hasta salir del vídeo
  }
  // arranca suave y acaba a velocidad constante
  function entra(k) { k = entre(k, 0, 1); var a = 0.4; return (k < a ? k * k / (2 * a) : k - a / 2) / (1 - a / 2); }
  function mide() { var L = entrada.offsetHeight - H; return L > 0 ? entre(-entrada.getBoundingClientRect().top / L, 0, 1) : 0; }
  var antesT = 0;
  function sigue(t) {                                 // la cámara persigue al dedo con suavidad, igual a 60 que a 120 Hz
    corre = 0;
    var dif = meta - avance, dt = antesT ? Math.min(50, t - antesT) : 16.7; antesT = t;
    avance = Math.abs(dif) < 0.0006 ? meta : avance + dif * (1 - Math.exp(-dt / 48));
    coloca();
    if (avance !== meta) corre = requestAnimationFrame(sigue); else antesT = 0;
    if (avance > 0.01 && avance < 1 || meta === 1) ponVideo();
  }
  function ponVideo() { if (playa.paused && !d.hidden) { var q = playa.play(); if (q && q.catch) q.catch(function () {}); } }

  function pintaPortada() {
    var DUR = 5400, t0 = 0, k = 0, antes = 0, tandas = 0, suma = 0;
    function paso(t) {
      if (!t0) { t0 = antes = t; }
      var dt = Math.min(60, t - antes); antes = t;
      suma += dt; if (++tandas === 12) { if (suma / 12 > 38 && calidad > 0.45) { calidad *= 0.72; talla(); } tandas = suma = 0; }
      k = Math.min(1, k + dt / DUR * (meta > 0.004 ? 6 : 1));    // si ya está bajando, se da prisa
      P.pinta(0.9 + 16 * k);
      if (!corre) coloca();
      if (k < 1) requestAnimationFrame(paso);
      else { lista = true; if (calidad < 1) { calidad = 1; talla(); coloca(); } playa.preload = 'auto'; if (playa.paused && playa.readyState < 2) playa.load(); }
    }
    requestAnimationFrame(paso);
  }
  function portadaFija() {                             // sin WebGL o con «menos movimiento»: lámina quieta y el vídeo debajo
    raiz.classList.remove('directo'); escena.classList.add('fija');
    playa.classList.add('suelta'); playa.removeAttribute('style'); playa.preload = 'metadata';
    if (quieto) playa.controls = true;
    entrada.appendChild(playa); encuadra(); playa.removeAttribute('style');
  }
  // si alguien llega con un ancla o vuelve atrás a media página, la portada ya está pintada
  if (raiz.classList.contains('directo') && window.Porton) {
    encuadra();
    var tarde = setTimeout(function () { escena.classList.add('fija'); }, 3800);
    Porton(lienzo, ancha.matches ? 'd' : 'm').then(function (x) {
      clearTimeout(tarde); P = x;
      var yaVista = escena.classList.contains('fija') || scrollY > innerHeight * 0.4;
      escena.classList.remove('fija');
      meta = avance = mide(); encuadra();
      if (yaVista) { P.pinta(17); coloca(); lista = true; playa.preload = 'auto'; } else pintaPortada();
      alPasar.push(function () {
        var m = mide(); if (m === meta) return; meta = m;
        if (!corre) corre = requestAnimationFrame(sigue);
      });
      lienzo.addEventListener('webglcontextlost', function (e) { e.preventDefault(); P = null; alPasar = alPasar.slice(0, 0).concat(resto); portadaFija(); });
    }).catch(function () { clearTimeout(tarde); portadaFija(); });
  } else portadaFija();
  var resto = [];
  var anchoAntes = innerWidth, altoAntes = innerHeight;
  addEventListener('resize', function () {
    if (innerWidth === anchoAntes && Math.abs(innerHeight - altoAntes) < 130 && matchMedia('(pointer: coarse)').matches) return;  // solo se escondió la barra del navegador
    anchoAntes = innerWidth; altoAntes = innerHeight; encuadra(); dibujaHuellas(); pasa();
  });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { encuadra(); });
  new IntersectionObserver(function (es) { if (!es[0].isIntersecting) playa.pause(); else if (avance > 0.02 || playa.classList.contains('suelta') && !quieto) ponVideo(); }).observe(playa.classList.contains('suelta') ? playa : entrada);

  /* Desplazamientos guiados: se paran si la persona toca */
  var guiado = false, sinFreno = function () {};
  function vePara(y1, ms) {
    var y0 = scrollY, t0 = performance.now(), alto = false;
    if (quieto) { scrollTo({ top: y1, behavior: 'instant' }); return; }
    guiado = true; sinFreno();
    ['wheel', 'touchstart', 'keydown'].forEach(function (n) { addEventListener(n, function () { alto = true; }, { passive: true, once: true }); });
    (function paso(t) {
      if (alto) { guiado = false; return; }
      var k = entre((t - t0) / ms, 0, 1);
      scrollTo({ top: Math.round(y0 + (y1 - y0) * suave(k)), behavior: 'instant' });
      if (k < 1) requestAnimationFrame(paso); else setTimeout(function () { guiado = false; }, 120);
    })(t0);
  }
  $('abrir').addEventListener('click', function () { vePara(entrada.offsetHeight - H, 2800); });
  $('sigue').addEventListener('click', function () {
    if (meta < 0.9) { vePara(entrada.offsetHeight - H, 900 + 1900 * (1 - meta)); return; }      // aún no ha entrado: primero, al vídeo
    vePara($('historia').getBoundingClientRect().top + scrollY, 1300);
  });
  $('subir').addEventListener('click', function () { vePara(0, 900); });

  /* ===== Freno en el vídeo: quien baja muy fuerte se para con el vídeo a pantalla completa =====
     Solo actúa una vez, llegando desde arriba; en cuanto se ha parado, el siguiente gesto va libre (y hacia arriba no frena nunca).
     Con el dedo se deja correr la inercia y se frena en el último tramo (en iPhone un scrollTo corta la inercia; en Android hace falta además .quieta). Con rueda o panel táctil se retiene la rueda. */
  (function () {
    if (!raiz.classList.contains('directo') || quieto) return;
    var iOS = !!(window.CSS && CSS.supports && CSS.supports('-webkit-touch-callout', 'none')), dedo = matchMedia('(pointer: coarse)').matches;
    var armado = false, tocando = false, anima = 0, sujeta = 0, espera = 0, yA = scrollY, tA = 0, v = 0;
    var preso = 0, minimo = 0, tR = 0, dR = 0, tM = 0, dM = 0, destino = 0;
    function tope() { return entrada.offsetHeight - H; }
    function arma(si) {
      if (si === armado) return; armado = si;
      if (si) { escena.classList.remove('llega'); addEventListener('wheel', rueda, { passive: false }); } else if (!preso) removeEventListener('wheel', rueda);
    }
    function para() { if (anima) { cancelAnimationFrame(anima); anima = 0; } raiz.classList.remove('quieta'); }
    function llego() { arma(false); escena.classList.add('llega'); }
    // del punto actual al tope, empezando a la velocidad que llevaba y frenando hasta cero
    function frena(vel) {
      var a = scrollY, L = tope(), D = L - a, T = D > 0 ? entre(2 * D / Math.max(vel, 0.1), 200, 560) : 300, t0 = 0;
      clearTimeout(espera); arma(false); para(); if (dedo && !iOS) raiz.classList.add('quieta');
      anima = requestAnimationFrame(function paso(t) {
        if (!t0) t0 = t - 16; var k = entre((t - t0) / T, 0, 1);
        scrollTo({ top: Math.round(a + D * (D > 0 ? 1 - (1 - k) * (1 - k) : suave(k))), behavior: 'instant' });
        if (k < 1) anima = requestAnimationFrame(paso); else { para(); sujeta = performance.now() + 350; llego(); }
      });
    }
    function mira() {
      var y = scrollY, t = performance.now(), L = tope(), dt = t - tA;
      if (dt > 0) { var n = (y - yA) / dt; v = dt > 90 ? n : v * 0.4 + n * 0.6; } yA = y; tA = t;
      if (guiado || anima || !P) return;
      if (!tocando && t < sujeta && Math.abs(y - L) > 1) { scrollTo({ top: L, behavior: 'instant' }); return; }
      if (!armado) { if (y < L - H * 0.4) arma(true); return; }
      clearTimeout(espera);
      if (Math.abs(y - L) <= 1) { if (!tocando) espera = setTimeout(llego, 140); return; }
      if (tocando) return;                            // con el dedo puesto manda el dedo
      if (dedo && v > 0.25 && y > L - Math.max(60, v * 170) && y < L + H * 0.35) { frena(v); return; }
      if (y > L) { arma(false); return; }
      if (dedo) reposa();
    }
    // si se queda a un paso del vídeo, termina de entrar
    function reposa() { clearTimeout(espera); espera = setTimeout(function () { var q = tope() - scrollY; if (armado && !tocando && !guiado && v > 0 && q > 1 && q < H * 0.4) frena(q / 230); }, 150); }
    function rueda(e) {
      if (e.ctrlKey || !e.deltaY) return;
      var L = tope(), y = scrollY, t = e.timeStamp, dy = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? H : 1), hueco = t - tR;
      if (preso) {                                    // la inercia que queda se ignora; un gesto nuevo (una pausa, más fuerza, o una rueda que sigue girando igual) ya pasa
        var gira = false; if (t - tM > 220) { gira = dy > 40 && dy >= dM * 0.97; tM = t; dM = dy; }
        if (dy < 0 || t - preso > 6000 || t - preso > minimo && (hueco > 140 || dy > dR * 1.35 + 6) || gira && t - preso > 800) { preso = sujeta = 0; para(); if (!armado) { removeEventListener('wheel', rueda); return; } }
        else { e.preventDefault(); tR = t; dR = dy; sujeta = performance.now() + 130; return; }
      }
      destino = (hueco > 250 ? y : Math.max(destino, y)) + dy; tR = t; dR = dy;
      if (armado && dy > 0 && y < L && destino >= L && !guiado) { e.preventDefault(); preso = tM = t; dM = dy; minimo = hueco > 250 ? 200 : 450; frena(Math.max(1.2, v)); }
    }
    addEventListener('scroll', mira, { passive: true });
    addEventListener('touchstart', function () { tocando = true; para(); sujeta = 0; preso = 0; clearTimeout(espera); if (armado && scrollY >= tope() - 4) arma(false); }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (n) {
      addEventListener(n, function (e) {
        if (e.touches.length) return; tocando = false;
        if (!armado) return;
        var y = scrollY, L = tope(); if (performance.now() - tA > 90) v = 0;
        if (v > 0.25 && y > L - Math.max(60, v * 170) && y < L + H * 0.2) frena(v); else if (y > L + 1) arma(false); else reposa();
      }, { passive: true });
    });
    sinFreno = function () { para(); sujeta = preso = 0; clearTimeout(espera); arma(false); };
    alPasar.push(function () { if (!armado && !guiado && !anima && P && scrollY < tope() - H * 0.4) arma(true); });
  })();

  /* ===== Huellas: dos pares de pasos que se cruzan y ya no se separan ===== */
  function curva(Q) {                                 // línea suave que pasa por los puntos
    var o = [], n = 18, P = [[2 * Q[0][0] - Q[1][0], 2 * Q[0][1] - Q[1][1]]].concat(Q, [[2 * Q[Q.length - 1][0] - Q[Q.length - 2][0], 2 * Q[Q.length - 1][1] - Q[Q.length - 2][1]]]);
    for (var i = 1; i < P.length - 2; i++) for (var j = 0; j < n; j++) {
      var t = j / n, a = P[i - 1], b = P[i], c = P[i + 1], e = P[i + 2], f = function (k) { return 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t); };
      o.push([f(0), f(1)]);
    }
    o.push(Q[Q.length - 1]); return o;
  }
  function mideLinea(L) { var s = [0]; for (var i = 1; i < L.length; i++) s.push(s[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return s; }
  function enPunto(L, s, u) {
    var i = 1; while (i < s.length - 1 && s[i] < u) i++;
    var k = (u - s[i - 1]) / (s[i] - s[i - 1] || 1), a = L[i - 1], b = L[i], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dx: (b[0] - a[0]) / m, dy: (b[1] - a[1]) / m };
  }
  // dos trayectorias que van trenzándose alrededor de una línea central
  function trenza(C, amp, onda, fase) {
    var L = curva(C), s = mideLinea(L), A = [], B = [];
    for (var u = 0; u <= s[s.length - 1]; u += 6) {
      var q = enPunto(L, s, u), o = amp * Math.cos(2 * Math.PI * u / onda + (fase || 0));
      A.push([q.x - q.dy * o, q.y + q.dx * o]); B.push([q.x + q.dy * o, q.y - q.dx * o]);
    }
    return [A, B];
  }
  // camina(línea ya densa, quién: 0 ella / 1 él, alto de la huella) → lista de pisadas
  function camina(L, quien, alto, o) {
    o = o || {}; var s = mideLinea(L), T = s[s.length - 1], paso = alto * (o.paso || 0.64), out = [], pie = quien;
    for (var u = o.desde || 0; u <= T; u += paso) {
      var q = enPunto(L, s, u), lado = pie % 2 ? 1 : -1, sep = alto * 0.155;
      out.push({ x: q.x - q.dy * lado * sep, y: q.y + q.dx * lado * sep, r: Math.atan2(q.dy, q.dx) * 180 / Math.PI + 90 + lado * 5, c: quien * 2 + (pie % 2), u: u / T });
      pie++;
    }
    return out;
  }
  function estampa(caja, H_, F, alto, noche) {
    var f = d.createDocumentFragment();
    F.forEach(function (q) {
      var i = d.createElement('i'); i.className = 'huella';
      i.style.cssText = 'left:' + q.x.toFixed(1) + 'px;top:' + q.y.toFixed(1) + 'px;--h:' + alto.toFixed(1) + 'px;--r:' + q.r.toFixed(1) + 'deg;--c:' + (q.c * 33.3333).toFixed(2) + '%' + (noche && noche(q) ? ';--f:100%' : '');
      f.appendChild(i); q.el = i;
    });
    caja.appendChild(f);
  }
  var rastros = [];
  function rastro(caja, F, modo) { F.sort(function (a, b) { return modo === 'y' ? a.y - b.y : a.u - b.u; }); rastros.push({ caja: caja, F: F, modo: modo, i: 0 }); }
  function revela() {
    var alto = innerHeight;
    for (var k = 0; k < rastros.length; k++) {
      var r = rastros[k]; if (r.i >= r.F.length) continue;
      var b = r.caja.getBoundingClientRect(); if (b.top > alto) continue;
      var lim = r.modo === 'y' ? alto * 0.80 - b.top : entre((alto * 0.86 - b.top) / (b.height * (r.tramo || 0.8)), 0, 1);
      while (r.i < r.F.length && (r.modo === 'y' ? r.F[r.i].y : r.F[r.i].u) <= lim) { r.F[r.i].el.classList.add('on'); r.i++; }
    }
  }
  function dibujaHuellas() {
    rastros = [];
    var esc = matchMedia('(min-width: 900px)').matches, plano = matchMedia('(min-width: 960px)').matches;
    // --- nuestra historia
    var c = $('huellas-anos'); c.textContent = '';
    var w = c.clientWidth, h = c.clientHeight, X, Y, pto, ella, el, tr, F, alto;
    if (!esc) {
      // la pareja rodea cada sol por el lado libre: el camino sale de dónde están los soles
      X = w / 390; Y = X; pto = function (a) { return [a[0] * X, a[1] * Y]; }; alto = 46 * X;
      var ys = Array.prototype.map.call($('soles').children, function (li) { return li.offsetTop / X; }), cr = ys[0] + 127, lado = 112;      // cr: donde se cruzan, justo debajo de la primera foto
      ella = [[-26, cr - 268], [16, cr - 190], [62, cr - 104], [126, cr - 32], [195, cr]]; el = ella.map(function (q) { return [390 - q[0], q[1]]; });
      var bx = c.getBoundingClientRect().left / X;      // con la columna centrada, los dos entran desde los bordes de la pantalla
      if (bx > 12) { ella = [[-26 - bx, cr - 254], [-26 - bx * 0.4, cr - 246], [2, cr - 214], [40, cr - 156], [82, cr - 92], [134, cr - 32], [195, cr]]; el = ella.map(function (q) { return [390 - q[0], q[1]]; }); }
      var C = [[195, cr]];
      for (var n = 1; n < ys.length; n++) { C.push([195, n === 1 ? (cr + ys[1]) / 2 - 8 : (ys[n - 1] + ys[n]) / 2]); C.push([n % 2 ? lado : 390 - lado, ys[n]]); }
      C.splice(1, 1, [150, cr + (ys[1] - cr) * 0.46]); var ul = ys.length - 1, hacia = ul % 2 ? 1 : -1; C.push([195 - 55 * hacia, ys[ul] + 78]); C.push([195 - hacia, ys[ul] + 128]);
      tr = trenza(C.map(pto), 20 * X, 330 * X, Math.PI / 2);
    } else {
      X = Math.min(w / 1440, 1.04); Y = h / 890; var ox = (w - 1440 * X) / 2, fx = ox / X; pto = function (a) { return [a[0] * X + ox, a[1] * Y]; }; alto = 62 * X;      // en pantallas grandes, el dibujo se queda en la columna y las huellas entran y salen por los bordes
      ella = [[-30, 478], [62, 488], [156, 528], [250, 568], [340, 580]]; el = [[-30, 808], [84, 782], [186, 720], [272, 644], [340, 580]];
      tr = trenza([[340, 580], [452, 512], [562, 428], [700, 392], [850, 404], [1010, 390], [1170, 402], [1330, 384], [1480, 372]].concat(fx > 10 ? [[1480 + fx, 384]] : []).map(pto), 23 * X, 460 * X, Math.PI / 2);
      if (fx > 10) { ella.unshift([-30 - fx, 470]); el.unshift([-30 - fx, 822]); }
    }
    F = camina(curva(ella.map(pto)).concat(tr[0]), 0, alto).concat(camina(curva(el.map(pto)).concat(tr[1]), 1, alto, { desde: alto * 0.3 }));
    estampa(c, h, F, alto); rastro(c, F, esc ? 'u' : 'y');
    // --- así será el día
    c = $('huellas-plan'); c.textContent = ''; w = c.clientWidth; h = c.clientHeight;
    if (!plano) {
      var u = Math.min(w / 100, 4.7), m = w / 2, ab = (m - 50 * u) * 0.6, li = $('horas').children, yy = function (k) { return li[k].offsetTop + li[k].offsetHeight * 0.52; };
      alto = 12 * u; var izq = m - 33 * u - ab, der = m + 33 * u + ab;
      tr = trenza([[m + 49 * u + ab, -10], [m + 42 * u + ab, yy(0) - 44 * u], [der + 1 * u, yy(0)], [m + 1 * u, (yy(0) + yy(1)) / 2 + 4 * u], [izq, yy(1)], [m, (yy(1) + yy(2)) / 2], [der, yy(2)], [m, (yy(2) + yy(3)) / 2], [izq, yy(3)], [m - 22 * u, h * 0.575], [m - 6 * u, h * 0.622], [m + 10 * u, h * 0.672], [m + 24 * u, h * 0.715], [der, yy(4)], [m - 3 * u, (yy(4) + yy(5)) / 2 + 3 * u], [izq, yy(5) - 8 * u], [izq + 2 * u, yy(5) + 14 * u]], 5.6 * u, 78 * u, 0);
      F = camina(tr[0], 0, alto).concat(camina(tr[1], 1, alto, { desde: alto * 0.3 }));
      estampa(c, h, F, alto, function (q) { return q.y / h > 0.652; }); rastro(c, F, 'y');
    } else {
      var W = Math.min(w, 1497); alto = 0.040 * W; var y = 0.573 * h;
      tr = trenza([[-20, y + 6], [0.12 * w, y - 4], [0.28 * w, y + 5], [0.44 * w, y - 3], [0.6 * w, y + 5], [0.76 * w, y - 4], [0.9 * w, y + 3], [0.985 * w, y]], 0.0135 * W, 0.24 * W, 0);
      F = camina(tr[0], 0, alto).concat(camina(tr[1], 1, alto, { desde: alto * 0.3 }));
      estampa(c, h, F, alto, function (q) { return q.x / w > 0.672; }); rastro(c, F, 'u'); rastros[rastros.length - 1].tramo = 0.62;
    }
    // --- el mapa: del ascensor del parking a la finca (medidas del dibujo, 660 de ancho)
    c = $('huellas-mapa'); c.textContent = ''; X = c.clientWidth / 660; alto = 29 * X;
    F = camina(curva([[404, 478], [421, 458], [412, 428], [396, 396], [376, 356], [340, 346], [312, 349]].map(function (a) { return [a[0] * X, a[1] * X]; })), 0, alto);
    estampa(c, c.clientHeight, F, alto); rastro(c, F, 'u'); rastros[rastros.length - 1].tramo = 0.9;
    // --- la pista de «¿Vienes?»: ellos llegan bailando y queda sitio para ti
    c = $('pista'); c.textContent = ''; w = c.clientWidth; h = c.clientHeight; alto = Math.min(50, w / 7);
    var fin = Math.max(w * 0.62, w - 190);
    var x0 = -(c.getBoundingClientRect().left - c.closest('.hoja').getBoundingClientRect().left) + 14;
    tr = trenza([[x0, h * 0.5], [fin * 0.35, h * 0.44], [fin * 0.7, h * 0.56], [fin, h * 0.5]], alto * 0.4, alto * 5.4, 0);
    F = camina(tr[0], 0, alto).concat(camina(tr[1], 1, alto, { desde: alto * 0.3 }));
    [[0, 0, -7], [1, 0.42, 7]].forEach(function (q) { F.push({ x: fin + alto * 1.55 + q[1] * alto, y: h * 0.52, r: q[2], c: 2 + q[0], u: 0.99, tuyo: 1 }); });
    estampa(c, h, F, alto); F.forEach(function (q) { if (q.tuyo) q.el.classList.add('tuyo'); }); rastro(c, F, 'u'); rastros[rastros.length - 1].tramo = 2.6;
    revela();
  }
  dibujaHuellas();
  alPasar.push(revela); resto.push(revela);
  addEventListener('load', function () { dibujaHuellas(); });

  /* ===== Mandos: claros de noche, oscuros de día ===== */
  var mandos = $('mandos'), tonos = Array.prototype.slice.call(d.querySelectorAll('[data-tono]')), plan = $('plan'), acciones = d.querySelector('.vienes .acciones');
  function esNoche(y) {                               // ¿es oscuro el fondo a esta altura de la pantalla?
    var n = false;
    for (var i = 0; i < tonos.length; i++) { var b = tonos[i].getBoundingClientRect(); if (b.top <= y && b.bottom > y) n = tonos[i].dataset.tono === 'noche' || tonos[i] === plan && (innerWidth >= 960 || (y - b.top) / b.height > 0.655); }
    return n;
  }
  function tono() {
    mandos.classList.toggle('noche', esNoche(40));
    var q = acciones.getBoundingClientRect(); mandos.classList.toggle('sobra', q.top < innerHeight - 30 && q.bottom > 80);   // con los botones de «¿Vienes?» a la vista, el de arriba sobra
  }
  alPasar.push(tono); resto.push(tono); tono();

  /* ===== El sol se pone y la luna sale al llegar a su hora ===== */
  var vigia = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('ya'); vigia.unobserve(e.target); } }); }, { rootMargin: '0px 0px -22% 0px' });
  d.querySelectorAll('.astro').forEach(function (a) { if (quieto) a.classList.add('ya'); else vigia.observe(a); });

  /* ===== Cuenta atrás hasta las 18:30 del 19 de junio de 2027 en Madrid ===== */
  var fecha = Date.UTC(2027, 5, 19, 16, 30), cd = ['d', 'h', 'm', 's'].map(function (k) { return $('cd-' + k); });
  function tic() {
    var q = Math.max(0, fecha - Date.now()), v = [Math.floor(q / 864e5), Math.floor(q / 36e5) % 24, Math.floor(q / 6e4) % 60, Math.floor(q / 1e3) % 60];
    v.forEach(function (n, i) { var t = i ? String(n).padStart(2, '0') : String(n); if (cd[i].textContent !== t) cd[i].textContent = t; });
  }
  tic(); setInterval(tic, 1000);

  /* ===== Final: el lema baila, las bombillas parpadean y las estrellas titilan ===== */
  var n = 0;
  d.querySelectorAll('#lema > span').forEach(function (l) {
    var t = l.textContent; l.textContent = '';
    Array.prototype.forEach.call(t, function (ch) { var i = d.createElement('i'); i.textContent = ch; i.style.setProperty('--i', n); i.style.setProperty('--g', ((n % 3) - 1) * 3); l.appendChild(i); if (ch !== ' ') n++; });
  });
  new IntersectionObserver(function (es) { $('lema').classList.toggle('bailan', es[0].isIntersecting); }, { threshold: 0.3 }).observe($('lema'));
  // posiciones de las bombillas pintadas en la lámina de noche
  function guirnalda(p, q, f) {
    var L = [], k; for (k = 0; k <= 160; k++) { var t = k / 160; L.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + f * 4 * t * (1 - t)]); }
    var s = mideLinea(L), T = s[s.length - 1], m = Math.max(2, Math.floor(T / 47)), o = [];
    for (k = 1; k < m; k++) { var c = enPunto(L, s, T * k / m); o.push([c.x, c.y + 13]); } return o;
  }
  var luces = $('luces');
  guirnalda([250, 176], [736, 214], 118).concat(guirnalda([736, 214], [1246, 172], 112), [[98.3, 189.5], [149.2, 203], [201.9, 201.1], [1297.7, 195.3], [1349.3, 194.8]]).forEach(function (b, k) {
    var i = d.createElement('i'), golpes = [6, 8, 10][k * 2 % 3]; i.appendChild(d.createElement('b'));      // golpes de 0,4 s: el mismo compás con el que baila la frase
    i.style.cssText = '--x:' + b[0].toFixed(1) + ';--y:' + b[1].toFixed(1) + ';--d:' + (golpes * 0.4).toFixed(1) + 's;--t:-' + (k * 5 % golpes * 0.4).toFixed(1) + 's'; luces.appendChild(i);
  });
  // estrellas pintadas en el cielo: sitio, color del cielo que tienen alrededor (las tapa al apagarse) y tamaño
  [[43.7, -352.6, '27244a', 5], [76.8, -108.6, '292551', 4], [179.2, -243.4, '231e48', 4], [186.9, -141.1, '201c45', 4], [267.9, -237.3, '231e47', 4], [306.1, -74.3, '2d2857', 6], [336.5, 49.5, '3f376b', 4], [357.4, -307.2, '1f1b41', 4], [409.5, -96.1, '1a163f', 4], [434.2, -242.0, '1c183d', 5], [458.6, 105.2, '3f346a', 4], [577.7, 91.7, '2a2153', 2], [728.3, 115.2, '382d62', 4], [800.8, 102.6, '40356b', 3], [950.6, 31.8, '4b4276', 4], [1000.5, -131.8, '2e2957', 4], [1019.9, 39.5, '40376c', 3], [1030.6, -250.1, '1e1a42', 5], [1098.0, -170.6, '1e1a43', 3], [1162.5, -39.1, '3b3466', 5], [1233.3, -154.8, '24204a', 4], [1238.0, -327.9, '26224a', 4], [1280.0, -237.1, '1f1b42', 4], [1291.6, -83.1, '2c2656', 4], [1334.4, 6.6, '2f2659', 4], [1421.9, -78.2, '2e2856', 4], [474, -58, '0000', 0], [612, -92, '0000', 0], [664, 18, '0000', 0]].forEach(function (e, k) {
    var i = d.createElement('i'), dura = 3.6 + k * 1.7 % 3.2;
    i.style.cssText = '--x:' + e[0] + ';--y:' + e[1] + ';--c:#' + e[2] + ';--s:' + (e[3] + 9) + ';--g:' + (24 + k * 7 % 16) + ';--d:' + dura.toFixed(2) + 's;--t:' + (-(k * 0.618 % 1) * dura).toFixed(2) + 's'; $('estrellas').appendChild(i);
  });
  new IntersectionObserver(function (es) { $('noche-lamina').classList.toggle('vista', es[0].isIntersecting); }).observe($('noche-lamina'));

  /* ===== Avisos ===== */
  var recado = $('recado'), carta = $('carta'), reloj = 0;
  function avisa(t) {
    var casa = carta.open ? carta : d.body; if (recado.parentNode !== casa) casa.appendChild(recado);
    recado.hidden = true; void recado.offsetWidth; recado.textContent = t; recado.hidden = false;
    clearTimeout(reloj); reloj = setTimeout(function () { recado.hidden = true; }, 3400);
  }

  /* ===== «Sonando ahora»: la tarjeta cambia al pulsar «Añadir» ===== */
  var tema = $('tema'), quien = $('tema-artista'), titulo = $('titulo'), artista = $('artista'), disco = $('disco'), listaC = $('lista');
  function parte(t) {
    var m = t.split(/\s+[-–—]\s+|\s*[–—]\s*/); if (m.length > 1) return { artista: m[0].trim(), titulo: m.slice(1).join(' - ').trim() };
    return { artista: '', titulo: t.trim() };
  }
  function caratula(t) { var s = 0; for (var i = 0; i < t.length; i++) s = (s * 31 + t.charCodeAt(i)) >>> 0; return 1 + s % 4; }
  function tarjeta(q) {                                 // sin nada: lo que hay puesto ahora
    if (!q) return { titulo: titulo.textContent, artista: artista.textContent, disco: disco.getAttribute('src') };
    titulo.textContent = q.titulo; artista.textContent = q.artista;
    if (disco.getAttribute('src') !== q.disco) disco.setAttribute('src', q.disco);
  }
  function muestraTema(t) {
    var q = parte(t);
    tarjeta({ titulo: q.titulo || t, artista: q.artista || 'En la lista de la noche', disco: 'img/disco-' + caratula(q.titulo + q.artista) + '.webp' });
  }
  function ponEnLista(t) {
    var q = parte(t), li = d.createElement('li'), im = d.createElement('img'), s = d.createElement('span');
    im.src = 'img/disco-' + caratula(q.titulo + q.artista) + '.webp'; im.alt = ''; im.width = im.height = 52;
    s.textContent = q.titulo || t; if (q.artista) { var a = d.createElement('small'); a.textContent = q.artista; s.appendChild(a); }
    li.appendChild(im); li.appendChild(s); listaC.insertBefore(li, listaC.firstChild); return li;
  }
  // al añadir una canción, la tarjeta tiene que quedar a la vista entera (si ya lo está, la página no se mueve)
  function ensenaTarjeta() {
    setTimeout(function () {
      var c = d.querySelector('.sonando'), r = c.getBoundingClientRect(), alto = innerHeight;
      if (r.top >= 0 && r.bottom <= alto) return;
      scrollBy({ top: r.height < alto - 24 ? r.top - (alto - r.height) / 2 : r.bottom - alto + 12, behavior: quieto ? 'auto' : 'smooth' });
    }, matchMedia('(pointer: coarse)').matches ? 320 : 0);      // espera a que baje el teclado
  }
  $('pedir').addEventListener('submit', function (e) {
    e.preventDefault();
    var a = quien.value.trim(), c = tema.value.trim(), t = a ? a + ' - ' + c : c;      // a la hoja llega «Artista - Canción», o solo la canción
    if (!c) { (a || d.activeElement === tema ? tema : quien).focus(); if (a) avisa('Falta la canción.'); return; }
    var antes = tarjeta(), li = ponEnLista(t); muestraTema(t); quien.value = tema.value = ''; 
    if (matchMedia('(pointer: coarse)').matches) d.activeElement.blur(); else if (d.activeElement === tema) quien.focus();      // en el móvil se cierra el teclado
    ensenaTarjeta();
    Boda.mandaCancion(t).then(function () { avisa('¡Apuntada! Sonará esa noche.'); }, function () {
      li.remove(); tarjeta(antes); if (!tema.value && !quien.value) { quien.value = a; tema.value = c; }
      avisa('No se ha podido guardar. Revisa tu conexión y vuelve a intentarlo.');
    });
  });

  // si alguien escribe o pega «Artista - Canción» todo seguido en el primer hueco, cada cosa se va a su sitio
  quien.addEventListener('input', function () {
    var m = quien.value.match(/^(.*\S)\s+[-–—]\s*(.*)$/); if (!m) return;
    quien.value = m[1]; if (m[2] || !tema.value) tema.value = m[2]; tema.focus();
  });

  /* ===== Número de cuenta: copiar ===== */
  $('copiar').addEventListener('click', function () {
    var t = $('cuenta').textContent.trim();
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { avisa('Número copiado.'); }, function () { avisa('Mantén pulsado el número para copiarlo.'); });
  });

  /* ===== Calendario (directo, sin preguntar) y privacidad ===== */
  var priv = $('privacidad'), CAL_ICS = 'boda.ics';     // iPhone, iPad, Mac y Windows; en Android, Google Calendar
  var CAL_GOOGLE = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Boda de Elena y Alejandro') +
    '&dates=20270619T163000Z/20270620T020000Z&location=' + encodeURIComponent('Casa de Burgos, Calle Principal de Provincias, 3, 28011 Madrid') +
    '&details=' + encodeURIComponent('Que la vida siempre nos pille bailando. Toda la información: ' + location.origin + location.pathname);
  d.addEventListener('click', function (e) {
    if (e.target.closest('[data-calendario]')) {
      if (/android/i.test(navigator.userAgent)) window.open(CAL_GOOGLE, '_blank', 'noopener');
      else if (muestra) window.open('https://alejandroorzaez-wedding.github.io/boda.ics', '_blank', 'noopener');
      else location.href = CAL_ICS;
    }
    var c = e.target.closest('[data-cerrar-nota]'); if (c) c.closest('dialog').close();
    if (e.target === priv) priv.close();
  });
  $('ver-privacidad').addEventListener('click', function () { priv.showModal(); });

  /* ===== Música: arranca con el primer toque (antes no dejan los navegadores), nunca dentro del formulario, y se puede callar ===== */
  var can = $('cancion'), bm = $('musica'), quiere = true, empezo = false, volver = false, fid = 0;
  try { quiere = localStorage.getItem('boda-musica') !== 'off'; } catch (e) {}
  function pintaM() { var on = !can.paused; bm.setAttribute('aria-pressed', on ? 'true' : 'false'); bm.querySelector('use').setAttribute('href', on ? '#i-son' : '#i-mudo'); bm.classList.toggle('espera', !on && quiere && !empezo && !quieto); }
  function funde(a, ms, fin) { var id = ++fid, v0 = can.volume, t0 = performance.now(); (function s(t) { if (id !== fid) return; var k = Math.min(1, Math.max(0, (t - t0) / ms)); try { can.volume = v0 + (a - v0) * k; } catch (e) {} if (k < 1) requestAnimationFrame(s); else if (fin) fin(); })(t0); }
  function toca() { if (!quiere || carta.open || d.hidden) return; empezo = true; try { can.volume = 0; } catch (e) {} var p = can.play(); if (p && p.catch) p.catch(function () { empezo = false; pintaM(); }); funde(0.8, 1400); }
  function calla(ms) { if (!can.paused) funde(0, ms || 350, function () { can.pause(); }); }
  can.addEventListener('play', pintaM); can.addEventListener('pause', pintaM);
  bm.addEventListener('click', function () { quiere = can.paused; if (quiere) toca(); else calla(); try { localStorage.setItem('boda-musica', quiere ? 'on' : 'off'); } catch (e) {} pintaM(); });
  function primerToque(e) { if (empezo || !quiere) return; var t = e.target; if (t && t.closest && t.closest('#musica,dialog,[data-confirmar]')) return; toca(); }
  d.addEventListener('click', primerToque, true); d.addEventListener('keydown', primerToque, true);
  d.addEventListener('visibilitychange', function () { if (d.hidden) { volver = !can.paused; if (volver) can.pause(); } else if (volver) { volver = false; toca(); } });
  pintaM();

  /* ===== «Sigue bajando»: si alguien lleva unos segundos en el mismo sitio, un aviso le recuerda que hay más =====
     No sale en la portada ni en el vídeo (tienen el suyo), ni en «¿Vienes?» (ahí toca confirmar), ni al final, ni mientras se escribe. */
  var QUIETO_MS = 7000, baja = $('baja-mas'), quieta = 0, avisado = -1e6, fin = $('final');
  function guarda() { baja.classList.remove('ya'); }
  function libre() {                                  // un hueco abajo donde no tape ningún botón ni enlace
    var h = baja.offsetHeight, w = baja.offsetWidth, x0 = (innerWidth - w) / 2, C = [].filter.call(d.querySelectorAll('main a,main button,main input'), function (e) { return e.offsetWidth; }).map(function (e) { return e.getBoundingClientRect(); });
    for (var s = 0; s <= 150; s += 30) {
      var b = innerHeight - 16 - s, a = b - h;
      if (!C.some(function (r) { return r.bottom > a - 6 && r.top < b + 6 && r.right > x0 - 6 && r.left < x0 + w + 6; })) return s;
    }
    return -1;
  }
  function asoma() {
    var A = d.activeElement, q = acciones.getBoundingClientRect(), s;
    if (d.hidden || d.querySelector('dialog[open]') || A && /^(INPUT|TEXTAREA)$/.test(A.tagName)) return;
    if (raiz.classList.contains('directo') && entrada.getBoundingClientRect().bottom > innerHeight * 0.4) return;
    if (fin.getBoundingClientRect().top < innerHeight * 0.75 || q.top < innerHeight && q.bottom > 0) return;
    if (Math.abs(scrollY - avisado) < innerHeight * 0.5 || (s = libre()) < 0) return;   // una vez por sitio
    avisado = scrollY; baja.style.setProperty('--sube', s + 'px'); baja.classList.toggle('noche', esNoche(innerHeight - 40 - s)); baja.classList.add('ya');
  }
  function espera() { clearTimeout(quieta); quieta = setTimeout(asoma, QUIETO_MS); }
  addEventListener('scroll', function () { guarda(); espera(); }, { passive: true });
  ['pointerdown', 'keydown', 'input'].forEach(function (n) { d.addEventListener(n, function (e) { if (e.target !== baja && !baja.contains(e.target)) guarda(); espera(); }, { passive: true, capture: true }); });
  d.addEventListener('visibilitychange', espera);
  baja.addEventListener('click', function () { guarda(); vePara(Math.min(scrollY + innerHeight * 0.8, raiz.scrollHeight - innerHeight), 1000); });
  espera();

  window.Boda = { avisa: avisa, calla: calla, toca: toca, muestra: muestra, quieto: quieto, ponEnLista: ponEnLista, encuadra: function () { encuadra(); } };
  pasa();
})();
