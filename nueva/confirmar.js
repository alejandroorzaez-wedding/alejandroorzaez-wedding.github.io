/* Confirmar asistencia, paso a paso. Misma hoja de Google y mismo formato que la web actual:
     ?c=código → enlace personal · ?g=código → enlace de grupo
     GET  accion=invitacion|grupo   ·   POST accion=responder|cancion  (JSON en text/plain)
   Con data-muestra en <html> no se conecta a nada: usa una pareja inventada. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbyxA25JcfkJXW6I5-jrGoNxwV1QgDdH0Nnv82v_goGzmVdNXn2X_ZJgFqRCKXzLqIY/exec';
  var d = document, raiz = d.documentElement, $ = function (id) { return d.getElementById(id); };
  var muestra = Boda.muestra, carta = $('carta');
  var qs = new URLSearchParams(location.search), limpio = function (v) { return String(v || '').toLowerCase().replace(/[^a-z0-9-]/g, ''); };
  var COD = limpio(qs.get('c')), GRU = limpio(qs.get('g'));
  if (muestra) { COD = 'muestra'; GRU = ''; $('muestra').hidden = $('muestra-carta').hidden = false; }
  var DATOS = null, CARGA = null, ENGRUPO = false, INV = null, plus = null;

  /* ----- la hoja de Google (o la muestra) ----- */
  function espera(v, ms) { return new Promise(function (ok) { setTimeout(function () { ok(v); }, ms); }); }
  function pide(q) {
    if (muestra) return espera({ ok: true, tipo: 'invitacion', invitacion: { codigo: 'muestra', etiqueta: 'Marta y Luis', personas: ['Marta', 'Luis'], acompanante: false, respuesta: null }, canciones: [] }, 60);
    return fetch(API + '?' + new URLSearchParams(q).toString()).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function manda(c) {
    if (muestra) return espera({ ok: true, respuesta: Object.assign({}, c, { fecha: new Date().toLocaleDateString('es-ES') }) }, 550);
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(c) })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error((j && j.error) || 'error'); return j; });
  }
  Boda.mandaCancion = function (t) { return manda({ accion: 'cancion', codigo: INV ? INV.codigo : COD, grupo: GRU, cancion: t }); };
  function carga() {
    if (DATOS) return Promise.resolve(DATOS);
    if (!CARGA) CARGA = pide(COD ? { accion: 'invitacion', codigo: COD } : { accion: 'grupo', grupo: GRU }).then(function (j) { DATOS = j; CARGA = null; pintaInvitacion(); return j; }, function (e) { CARGA = null; throw e; });
    return CARGA;
  }
  function pintaInvitacion() {
    if (!DATOS || !DATOS.ok) return;
    ENGRUPO = DATOS.tipo === 'grupo';
    var h = $('hola'); h.textContent = 'Hola, ' + (ENGRUPO ? DATOS.nombre : DATOS.invitacion.etiqueta); h.hidden = false; Boda.encuadra();
    if (DATOS.cuenta) { $('cuenta').textContent = DATOS.cuenta; $('copiar').hidden = false; }
    if (!ENGRUPO) { INV = DATOS.invitacion; vacia(); textos(); if (INV.respuesta && INV.respuesta.asiste === 'si') $('pista').classList.add('pintada'); }
    (DATOS.canciones || []).forEach(Boda.ponEnLista);
  }

  /* ----- textos en singular o plural ----- */
  function varios() { return !!INV && (INV.personas.length > 1 || plus === 'si'); }
  function di(a, b) { return varios() ? a : b; }
  function pon(id, t) { $(id).textContent = t; }
  function conY(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; }
  function textos() {
    if (!INV) return; var dos = INV.personas.length > 1;
    pon('p-titulo', 'Hola, ' + INV.etiqueta);
    pon('t-venir', dos ? '¿Vendréis el sábado 19 de junio? Responded antes del 19 de mayo.' : '¿Vendrás el sábado 19 de junio? Responde antes del 19 de mayo.');
    pon('t-si', dos ? '¡Sí, allí estaremos!' : '¡Sí, allí estaré!'); pon('t-no', dos ? 'No podremos ir' : 'No podré ir');
    pon('t-ninos', di('¿Traéis niños?', '¿Traes niños?')); pon('t-mensaje', di('¿Algo que queráis decirnos?', '¿Algo que quieras decirnos?'));
    pon('t-adios', dos ? 'Os echaremos de menos' : 'Te echaremos de menos'); pon('t-adios-p', dos ? 'Si queréis, dejadnos unas palabras.' : 'Si quieres, déjanos unas palabras.');
    $('alergias').placeholder = 'Por ejemplo: ' + INV.personas[0] + ', sin gluten';
  }

  /* ----- pasos ----- */
  var pasos = {}; carta.querySelectorAll('.paso').forEach(function (f) { pasos[f.dataset.paso] = f; });
  var flujo = ['venir'], ix = 0, viene = null, enviada = false, SOLO = { cargando: 1, sinenlace: 1, fallo: 1, elegir: 1 };
  function inicio() { return ENGRUPO ? ['elegir', 'venir'] : ['venir']; }
  function flujoSi() { var f = inicio(); if (INV.personas.length > 1) f.push('quienes'); if (INV.acompanante) f.push('acompanante'); return f.concat(['ninos', 'alergias', 'mensaje', 'gracias']); }
  function flujoNo() { return inicio().concat(['adios', 'gracias']); }
  function huellitas(hechas, total) {
    var c = $('pasos');
    if (c.children.length !== total) { c.textContent = ''; for (var k = 0; k < total; k++) { var i = d.createElement('i'); i.style.setProperty('--c', (k % 4) * 33.3333 + '%'); i.style.setProperty('--l', (k % 2 ? 7 : -7) + 'px'); c.appendChild(i); } }
    Array.prototype.forEach.call(c.children, function (i, k) { i.classList.toggle('dado', k < hechas); });
  }
  function ensena(dir) {
    var n = flujo[ix], f = pasos[n];
    Object.keys(pasos).forEach(function (k) { pasos[k].hidden = k !== n; pasos[k].classList.remove('entra'); });
    void f.offsetWidth; if (dir) { f.style.setProperty('--lado', dir); f.classList.add('entra'); }
    var atras = $('paso-atras');
    if (SOLO[n]) { huellitas(0, 0); atras.style.visibility = 'hidden'; pon('paso-voz', ''); }
    else {
      var ini = ENGRUPO ? 1 : 0, tot = (viene ? flujo.length : flujoSi().length) - 1 - ini, pos = ix - ini;
      huellitas(n === 'gracias' ? tot : pos + 1, tot);
      pon('paso-voz', n === 'gracias' ? 'Respuesta enviada' : 'Paso ' + (pos + 1) + ' de ' + tot);
      atras.style.visibility = ix === 0 || n === 'gracias' ? 'hidden' : 'visible';
    }
    $('al-grupo').hidden = !(ENGRUPO && n === 'gracias');
    if (dir) f.querySelector('h2').focus({ preventScroll: true });
    carta.scrollTop = 0;
  }
  function anda(k) { ix = Math.max(0, Math.min(flujo.length - 1, ix + k)); ensena(k); }
  function solo(n, dir) { flujo = [n]; ix = 0; ensena(dir || 0); }
  function sinEnlace(malo) {
    pon('t-sinenlace', malo ? 'Este enlace no funciona' : 'Confirma desde tu enlace');
    pon('t-sinenlace-p', malo ? 'Puede que se haya copiado mal. Escríbenos y te lo volvemos a mandar.' : 'Para confirmar, abre el enlace personal que os hemos mandado. Si no lo encuentras, escríbenos y te lo reenviamos.');
    solo('sinenlace', 0);
  }
  function encamina(dir) {
    if (!COD && !GRU) { sinEnlace(false); return; }
    if (!DATOS) { solo('cargando', dir); carga().then(function () { if (carta.open) encamina(1); }, function () { if (carta.open) solo('fallo', 1); }); return; }
    if (!DATOS.ok) { sinEnlace(true); return; }
    if (ENGRUPO && !INV) { listaGrupo(); solo('elegir', dir); return; }
    if (enviada) { ensena(dir); return; }
    if (INV.respuesta) { yaRespondida(dir); return; }
    if (!viene) { flujo = inicio(); ix = flujo.length - 1; }
    ensena(dir);
  }
  function abre() {
    Boda.calla(300); raiz.classList.add('sin-scroll');
    if (!carta.open) carta.showModal();
    encamina(0); pasos[flujo[ix]].querySelector('h2').focus({ preventScroll: true });
  }
  carta.addEventListener('close', function () { raiz.classList.remove('sin-scroll'); Boda.toca(); });
  d.querySelectorAll('[data-confirmar]').forEach(function (b) { b.addEventListener('click', abre); });
  $('cerrar').addEventListener('click', function () { carta.close(); });
  carta.querySelectorAll('[data-cerrar]').forEach(function (b) { b.addEventListener('click', function () { carta.close(); }); });
  $('reintentar').addEventListener('click', function () { encamina(1); });
  $('paso-atras').addEventListener('click', function () { anda(-1); });

  /* ----- enlace de grupo ----- */
  function listaGrupo() {
    pon('t-elegir', 'Hola, ' + DATOS.nombre); var c = $('grupo'); c.textContent = '';
    if (!DATOS.invitaciones.length) { var p = d.createElement('p'); p.textContent = 'Aún no hay nadie en este grupo. Escríbenos y lo arreglamos.'; c.appendChild(p); }
    DATOS.invitaciones.forEach(function (it) {
      var b = d.createElement('button'), n = d.createElement('span'), s = d.createElement('small');
      b.type = 'button'; b.className = 'opcion'; n.textContent = it.etiqueta; s.textContent = it.respuesta ? 'Ya ha respondido' : 'Pendiente';
      b.appendChild(n); b.appendChild(s);
      b.addEventListener('click', function () { INV = it; vacia(); textos(); if (INV.respuesta) { yaRespondida(1); return; } flujo = inicio(); ix = flujo.length - 1; ensena(1); });
      c.appendChild(b);
    });
  }
  $('al-grupo').addEventListener('click', function () { INV = null; enviada = false; viene = null; listaGrupo(); solo('elegir', -1); });

  carta.querySelectorAll('[data-viene]').forEach(function (b) {
    b.addEventListener('click', function () { viene = b.dataset.viene; flujo = viene === 'si' ? flujoSi() : flujoNo(); ix = flujo.indexOf('venir'); anda(1); });
  });

  /* ----- quiénes, acompañante y niños ----- */
  var cajaP = $('personas');
  function ponPersonas(si) {
    cajaP.textContent = ''; if (!INV) return;
    INV.personas.forEach(function (n, k) {
      var l = d.createElement('label'), i = d.createElement('input'), m = d.createElement('i'), s = d.createElement('span');
      l.className = 'opcion'; i.type = 'checkbox'; i.name = 'asistentes'; i.value = n; i.id = 'per-' + k; i.checked = !si || si.indexOf(n) >= 0; m.setAttribute('aria-hidden', 'true'); s.textContent = n;
      l.appendChild(i); l.appendChild(m); l.appendChild(s); cajaP.appendChild(l);
    });
  }
  var acNombre = $('ac-nombre'), eAc = $('e-ac');
  acNombre.addEventListener('input', function () { eAc.hidden = true; });
  ['ac-si', 'ac-no'].forEach(function (id) { $(id).addEventListener('change', function () { plus = $(id).value; $('campo-ac').hidden = plus !== 'si'; eAc.hidden = true; if (plus === 'si') acNombre.focus(); textos(); }); });
  var ninos = 0, cajaN = $('ninos');
  function ponNinos(callado) {
    pon('nino-n', ninos); $('nino-menos').disabled = ninos === 0; $('nino-mas').disabled = ninos === 8;
    while (cajaN.children.length > ninos) cajaN.lastElementChild.remove();
    while (cajaN.children.length < ninos) {
      var n = cajaN.children.length + 1, f = d.createElement('div'); f.className = 'nino';
      f.innerHTML = '<div><label for="nino-' + n + '">Nombre</label><input id="nino-' + n + '" type="text" autocomplete="off"></div><div><label for="edad-' + n + '">Edad</label><input id="edad-' + n + '" type="number" inputmode="numeric" min="0" max="17"></div>';
      cajaN.appendChild(f); if (n === ninos && !callado) f.querySelector('input').focus();
    }
  }
  $('nino-menos').addEventListener('click', function () { ninos = Math.max(0, ninos - 1); ponNinos(true); });
  $('nino-mas').addEventListener('click', function () { ninos = Math.min(8, ninos + 1); ponNinos(); });
  ponNinos(true);

  /* ----- comprobar y avanzar ----- */
  var eQ = $('e-quienes'), eA = $('e-alergias');
  Object.keys(pasos).forEach(function (n) {
    pasos[n].addEventListener('submit', function (e) {
      e.preventDefault();
      if (n === 'quienes') { var hay = cajaP.querySelectorAll('input:checked').length > 0; eQ.hidden = hay; if (!hay) { cajaP.querySelector('input').focus(); return; } }
      if (n === 'acompanante') {
        if (!plus) { eAc.textContent = 'Elige una de las dos opciones.'; eAc.hidden = false; $('ac-si').focus(); return; }
        if (plus === 'si' && !acNombre.value.trim()) { eAc.textContent = 'Escribe su nombre para que tenga su sitio en la mesa.'; eAc.hidden = false; acNombre.focus(); return; }
        eAc.hidden = true;
      }
      if (n === 'alergias') { var ok = !$('alergias').value.trim() || $('acepto').checked; eA.hidden = ok; if (!ok) { $('acepto').focus(); return; } }
      if (n === 'mensaje' || n === 'adios') { envia(pasos[n]); return; }
      if (flujo.indexOf(n) >= 0) anda(1);
    });
  });
  $('sin-alergias').addEventListener('click', function () { $('alergias').value = ''; $('acepto').checked = false; eA.hidden = true; anda(1); });

  /* ----- lo que se manda ----- */
  function vienen() { return INV.personas.length < 2 ? [INV.personas[0]] : Array.prototype.map.call(cajaP.querySelectorAll('input:checked'), function (i) { return i.value; }); }
  function listaN() { var o = []; for (var k = 1; k <= ninos; k++) o.push({ nombre: $('nino-' + k).value.trim(), edad: $('edad-' + k).value.trim() }); return o; }
  function junta() {
    var si = viene === 'si';
    return { accion: 'responder', codigo: INV.codigo, grupo: GRU, asiste: si ? 'si' : 'no', asistentes: si ? vienen() : [], acompanante: si && INV.acompanante && plus === 'si' ? acNombre.value.trim() : '',
      ninos: si ? listaN() : [], alergias: si ? $('alergias').value.trim() : '', consentimiento: si && $('acepto').checked, mensaje: $(si ? 'mensaje' : 'mensaje-no').value.trim() };
  }
  function envia(f) {
    var b = f.querySelector('button[type=submit]'), er = f.querySelector('.e-envio'), t = b.textContent;
    b.disabled = true; b.textContent = 'Enviando…'; er.hidden = true;
    manda(junta()).then(function (j) {
      b.disabled = false; b.textContent = t; INV.respuesta = j.respuesta; enviada = true; resumen(false); ix = flujo.length - 1; ensena(1);
      $('pista').classList.toggle('pintada', viene === 'si'); if (viene === 'si') lluvia();
    }, function () { b.disabled = false; b.textContent = t; er.textContent = 'No se ha podido enviar. Revisa tu conexión y vuelve a intentarlo.'; er.hidden = false; });
  }
  function resumen(guardada) {
    var r = $('resumen'); r.textContent = '';
    function fila(a, b) { var x = d.createElement('dt'), y = d.createElement('dd'); x.textContent = a; y.textContent = b; r.appendChild(x); r.appendChild(y); }
    var fe = guardada && INV.respuesta && INV.respuesta.fecha ? ' el ' + INV.respuesta.fecha.split(' ')[0] : '';
    if (viene === 'si') {
      var v = vienen(); if (INV.acompanante) { if (plus === 'si') v.push(acNombre.value.trim() + ' (acompañante)'); else v[0] += ', sin acompañante'; }
      fila(v.length > 1 ? 'Vienen' : 'Viene', conY(v));
      var l = listaN().map(function (k) { return (k.nombre || 'Sin nombre') + (k.edad ? ' (' + k.edad + ')' : ''); });
      fila('Niños', ninos ? ninos + ': ' + l.join(', ') : 'No'); fila('Menú', $('alergias').value.trim() || 'Sin alergias ni embarazos');
      pon('t-gracias', guardada ? di('Ya nos respondisteis' + fe + '. Esto es lo que nos contasteis:', 'Ya nos respondiste' + fe + '. Esto es lo que nos contaste:') : di('Nos vemos el sábado 19 de junio. Esto es lo que nos habéis contado:', 'Nos vemos el sábado 19 de junio. Esto es lo que nos has contado:'));
    } else {
      var dos = INV.personas.length > 1; fila('Respuesta', dos ? 'No podréis venir' : 'No podrás venir');
      pon('t-gracias', guardada ? (dos ? 'Ya nos avisasteis' : 'Ya nos avisaste') + fe + '. Si cambian vuestros planes, podéis cambiar la respuesta.' : (dos ? 'Gracias por avisarnos. Brindaremos por vosotros.' : 'Gracias por avisar. Brindaremos por ti.'));
    }
    $('g-cal').hidden = viene !== 'si';
  }
  function vacia() {
    enviada = false; viene = null; plus = null; ninos = 0; ponNinos(true); ponPersonas(null);
    carta.querySelectorAll('input[type=radio],#acepto').forEach(function (i) { i.checked = false; });
    carta.querySelectorAll('textarea,#ac-nombre').forEach(function (i) { i.value = ''; });
    carta.querySelectorAll('.aviso').forEach(function (i) { i.hidden = true; }); $('campo-ac').hidden = true;
  }
  function rellena(r) {
    vacia(); if (!r) return; viene = r.asiste === 'si' ? 'si' : 'no';
    if (viene === 'si') {
      ponPersonas(r.asistentes || null);
      if (INV.acompanante) { plus = r.acompanante ? 'si' : 'no'; $('ac-' + plus).checked = true; acNombre.value = r.acompanante || ''; $('campo-ac').hidden = plus !== 'si'; }
      var l = (r.ninos || []).slice(0, 8); ninos = l.length; ponNinos(true);
      l.forEach(function (k, i) { $('nino-' + (i + 1)).value = k.nombre === 'Sin nombre' ? '' : k.nombre || ''; $('edad-' + (i + 1)).value = k.edad || ''; });
      $('alergias').value = r.alergias || ''; $('acepto').checked = !!r.consentimiento; $('mensaje').value = r.mensaje || '';
    } else $('mensaje-no').value = r.mensaje || '';
    flujo = viene === 'si' ? flujoSi() : flujoNo(); textos();
  }
  function yaRespondida(dir) { rellena(INV.respuesta); resumen(true); enviada = true; ix = flujo.length - 1; ensena(dir); }
  $('cambiar').addEventListener('click', function () { enviada = false; if (!viene) flujo = inicio(); ix = flujo.indexOf('venir'); ensena(-1); });

  /* ----- lluvia de pétalos al confirmar, con los colores de las flores ----- */
  function lluvia() {
    if (Boda.quieto) return;
    var c = $('petalos'), W = innerWidth, H = innerHeight, q = Math.min(2, devicePixelRatio || 1), x = c.getContext('2d'); c.width = W * q; c.height = H * q; x.setTransform(q, 0, 0, q, 0, 0);
    var col = ['#F3A9B6', '#F7B48C', '#F6D061', '#EE8A72', '#FFFFFF', '#A9C4B2'], P = [], k;
    for (k = 0; k < 90; k++) P.push({ x: Math.random() * W, y: -30 - Math.random() * H * 0.9, v: 1.5 + Math.random() * 1.9, s: 0.8 + Math.random() * 0.9, r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.05, f: Math.random() * 6.3, vf: 0.03 + Math.random() * 0.05, b: Math.random() * 6.3, c: col[k % col.length], h: k % 6 === 5 });
    var antes = 0, t0 = performance.now();
    (function cae(t) {
      var f = antes ? Math.min(3, (t - antes) / 16.7) : 1, viva = false; antes = t; x.clearRect(0, 0, W, H);
      P.forEach(function (p) {
        p.y += p.v * f; p.b += 0.025 * f; p.x += Math.sin(p.b) * 0.9 * f; p.r += p.vr * f; p.f += p.vf * f; if (p.y > H + 30) return; viva = true;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); var a = Math.cos(p.f); x.scale(p.s * (Math.abs(a) < 0.15 ? 0.15 : a), p.s); x.fillStyle = p.c; x.beginPath();
        if (p.h) x.ellipse(0, 0, 5.5, 9, 0, 0, 7); else { x.moveTo(0, 8); x.bezierCurveTo(-9, 3, -7, -8, -1.4, -7.6); x.quadraticCurveTo(0, -6, 1.4, -7.6); x.bezierCurveTo(7, -8, 9, 3, 0, 8); }
        x.fill(); x.restore();
      });
      if (viva && t - t0 < 9000 && carta.open) requestAnimationFrame(cae); else x.clearRect(0, 0, W, H);
    })(t0);
  }

  if (COD || GRU) carga().catch(function () {});

  /* ----- si la página se actualiza mientras alguien escribe, no se pierde lo escrito ----- */
  try {
    var hot = window.claude && window.claude.hot;
    if (hot) {
      if (hot.snapshot) hot.snapshot(function () { return INV && !enviada ? { v: 1, abierta: carta.open, paso: flujo[ix], viene: viene, plus: plus, r: viene ? junta() : null, tema: $('tema').value } : { v: 1, tema: $('tema').value }; });
      var vuelve = function (s) {
        if (!s || !s.v) return; if (s.tema) { $('tema').value = s.tema; $('tema').dispatchEvent(new Event('input')); }
        if (s.r) carga().then(function () { rellena(s.r); if (s.abierta) { raiz.classList.add('sin-scroll'); carta.showModal(); ix = Math.max(0, flujo.indexOf(s.paso)); ensena(0); } });
      };
      if (hot.ready) hot.ready(vuelve); else vuelve(hot.data);
    }
  } catch (e) {}
})();
