/**
 * @OnlyCurrentDoc
 *
 * Web de la boda de Elena y Alejandro: la hoja de Google que hace de «servidor».
 *
 *  - Invitados:  una fila por invitación (pareja, persona sola o familia).
 *                Al escribir el nombre salen solos el código, el enlace y el botón de WhatsApp.
 *  - Grupos:     enlaces compartidos para grupos de amigos.
 *  - Respuestas, Canciones: se rellenan solas desde la web.
 *  - Ajustes:    dirección de la web, número de cuenta y mensajes de WhatsApp.
 *
 * La web llama a este script (publicado como «Aplicación web») para leer la invitación
 * de cada enlace y para guardar las confirmaciones y las canciones.
 * No cambies los nombres de las pestañas ni el orden de las columnas.
 */

var H = {
  inv: 'Invitados',
  gru: 'Grupos',
  res: 'Respuestas',
  can: 'Canciones',
  aju: 'Ajustes',
  sum: 'Resumen',
  ayu: 'Cómo funciona'
};

var PENDIENTE = '⏳ Pendiente';
var ALFABETO = 'abcdefghjkmnpqrstuvwxyz23456789';

/* ------------------------------------------------------------------ */
/* Web: lectura (GET) y escritura (POST)                               */
/* ------------------------------------------------------------------ */

// Ojo: Apps Script reserva los parámetros «c» y «sid», por eso aquí se usan «codigo» y «grupo».
function doGet(e) {
  var p = (e && e.parameter) || {};
  var out;
  try {
    if (p.accion === 'invitacion') out = invitacion_(limpiar_(p.codigo));
    else if (p.accion === 'grupo') out = grupo_(limpiar_(p.grupo));
    else out = { ok: true, mensaje: 'La hoja de la boda está funcionando.' };
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return json_(out);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (b.accion === 'responder') return json_(responder_(b));
    if (b.accion === 'cancion') return json_(cancion_(b));
    return json_({ ok: false, error: 'accion-desconocida' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function invitacion_(code) {
  if (!code) return { ok: false, error: 'sin-codigo' };
  var inv = leerInvitados_().filter(function (i) { return i.codigo === code; })[0];
  if (!inv) return { ok: false, error: 'no-encontrada' };
  var resp = leerRespuestas_();
  return {
    ok: true,
    tipo: 'personal',
    invitacion: publica_(inv, resp),
    cuenta: ajuste_(3),
    canciones: cancionesDe_([code])
  };
}

function grupo_(code) {
  if (!code) return { ok: false, error: 'sin-codigo' };
  var g = leerGrupos_().filter(function (x) { return x.codigo === code; })[0];
  if (!g) return { ok: false, error: 'no-encontrada' };
  var resp = leerRespuestas_();
  var invs = leerInvitados_().filter(function (i) { return i.grupo && normal_(i.grupo) === normal_(g.nombre); });
  return {
    ok: true,
    tipo: 'grupo',
    codigo: g.codigo,
    nombre: g.nombre,
    invitaciones: invs.map(function (i) { return publica_(i, resp); }),
    cuenta: ajuste_(3),
    canciones: cancionesDe_([code].concat(invs.map(function (i) { return i.codigo; })))
  };
}

function publica_(inv, resp) {
  var r = resp[inv.codigo];
  return {
    codigo: inv.codigo,
    etiqueta: inv.etiqueta,
    personas: inv.personas,
    acompanante: inv.acompanante,
    respuesta: r ? r.datos : null
  };
}

function responder_(b) {
  var code = limpiar_(b.codigo);
  var inv = leerInvitados_().filter(function (i) { return i.codigo === code; })[0];
  if (!inv) return { ok: false, error: 'no-encontrada' };

  var si = b.asiste === 'si';
  var asistentes = [];
  if (si) {
    asistentes = lista_(b.asistentes).filter(function (n) { return inv.personas.indexOf(n) >= 0; });
    if (!asistentes.length && inv.personas.length === 1) asistentes = inv.personas.slice();
    if (!asistentes.length) return { ok: false, error: 'sin-asistentes' };
  }
  var acompanante = si && inv.acompanante ? texto_(b.acompanante, 80) : '';
  var ninos = [];
  if (si && Array.isArray(b.ninos)) {
    ninos = b.ninos.slice(0, 8).map(function (k) {
      return { nombre: texto_(k && k.nombre, 60) || 'Sin nombre', edad: texto_(k && k.edad, 3) };
    });
  }
  var consentimiento = si && b.consentimiento === true;
  var alergias = si && consentimiento ? texto_(b.alergias, 600) : '';
  var mensaje = texto_(b.mensaje, 1500);
  var adultos = asistentes.length + (acompanante ? 1 : 0);

  var estado;
  if (si) {
    estado = '✅ Sí · ' + adultos + (adultos === 1 ? ' adulto' : ' adultos');
    if (ninos.length) estado += ' + ' + ninos.length + (ninos.length === 1 ? ' niño' : ' niños');
  } else {
    estado = inv.personas.length > 1 ? '❌ No vienen' : '❌ No viene';
  }

  var ahora = new Date();
  var datos = {
    asiste: si ? 'si' : 'no',
    asistentes: asistentes,
    acompanante: acompanante,
    ninos: ninos,
    alergias: alergias,
    consentimiento: consentimiento,
    mensaje: mensaje,
    fecha: Utilities.formatDate(ahora, 'Europe/Madrid', "d/M/yyyy HH:mm")
  };

  var sh = hoja_(H.res);
  var filaExistente = 0, veces = 1;
  var n = sh.getLastRow();
  if (n >= 2) {
    var codigos = sh.getRange(2, 2, n - 1, 1).getValues();
    for (var k = 0; k < codigos.length; k++) {
      if (String(codigos[k][0]).trim().toLowerCase() === code) { filaExistente = k + 2; break; }
    }
    if (filaExistente) veces = (Number(sh.getRange(filaExistente, 13).getValue()) || 1) + 1;
  }

  var fila = [
    ahora,
    code,
    inv.etiqueta,
    inv.grupo,
    estado,
    asistentes.join(', '),
    adultos,
    acompanante,
    ninos.length,
    ninos.map(function (k) { return k.nombre + (k.edad ? ' (' + k.edad + ')' : ''); }).join(', '),
    alergias,
    mensaje,
    veces,
    JSON.stringify(datos)
  ];
  if (filaExistente) sh.getRange(filaExistente, 1, 1, fila.length).setValues([fila]);
  else sh.appendRow(fila);

  return { ok: true, respuesta: datos };
}

function cancion_(b) {
  var cancion = texto_(b.cancion, 120);
  if (!cancion) return { ok: false, error: 'vacia' };
  var code = limpiar_(b.codigo), g = limpiar_(b.grupo);
  var quien = '';
  if (code) {
    var inv = leerInvitados_().filter(function (i) { return i.codigo === code; })[0];
    if (inv) quien = inv.etiqueta;
  }
  if (!quien && g) {
    var gr = leerGrupos_().filter(function (x) { return x.codigo === g; })[0];
    if (gr) quien = gr.nombre;
  }
  var sh = hoja_(H.can);
  var n = sh.getLastRow();
  if (n >= 2) {
    var desde = Math.max(2, n - 30);
    var ultimas = sh.getRange(desde, 2, n - desde + 1, 3).getValues();
    var repetida = ultimas.some(function (r) {
      return normal_(r[0]) === normal_(cancion) && String(r[2]) === (code || g);
    });
    if (repetida) return { ok: true, repetida: true };
  }
  sh.appendRow([new Date(), cancion, quien || 'Sin enlace', code || g]);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Lectura de la hoja                                                  */
/* ------------------------------------------------------------------ */

function leerInvitados_() {
  var sh = hoja_(H.inv);
  var n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 5).getValues().map(function (v) {
    var etiqueta = String(v[0]).trim();
    var codigo = String(v[4]).trim().toLowerCase();
    if (!etiqueta || !codigo) return null;
    var personas = String(v[1]).split(',').map(function (s) { return s.trim(); }).filter(String);
    if (!personas.length) personas = personasDe_(etiqueta);
    return {
      etiqueta: etiqueta,
      personas: personas,
      acompanante: /^s[ií]/i.test(String(v[2]).trim()),
      grupo: String(v[3]).trim(),
      codigo: codigo
    };
  }).filter(Boolean);
}

function leerGrupos_() {
  var sh = hoja_(H.gru);
  var n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 2).getValues().map(function (v) {
    var nombre = String(v[0]).trim(), codigo = String(v[1]).trim().toLowerCase();
    return nombre && codigo ? { nombre: nombre, codigo: codigo } : null;
  }).filter(Boolean);
}

function leerRespuestas_() {
  var sh = hoja_(H.res);
  var n = sh.getLastRow();
  var out = {};
  if (n < 2) return out;
  sh.getRange(2, 1, n - 1, 14).getValues().forEach(function (v) {
    var code = String(v[1]).trim().toLowerCase();
    if (!code) return;
    var datos = null;
    try { datos = JSON.parse(v[13]); } catch (e) {}
    out[code] = { datos: datos };
  });
  return out;
}

function cancionesDe_(codigos) {
  var sh = hoja_(H.can);
  var n = sh.getLastRow();
  if (n < 2) return [];
  var set = {};
  codigos.forEach(function (c) { if (c) set[c] = true; });
  return sh.getRange(2, 2, n - 1, 3).getValues()
    .filter(function (r) { return set[String(r[2]).trim().toLowerCase()]; })
    .map(function (r) { return String(r[0]); })
    .slice(-40);
}

function ajuste_(fila) {
  return String(hoja_(H.aju).getRange(fila, 2).getValue() || '').trim();
}

function libro_() {
  var ss = SpreadsheetApp.getActive();
  if (ss) return ss;
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('LIBRO'));
}

function hoja_(nombre) {
  var sh = libro_().getSheetByName(nombre);
  if (!sh) throw new Error('Falta la pestaña «' + nombre + '»');
  return sh;
}

/* ------------------------------------------------------------------ */
/* Códigos automáticos al escribir en la hoja                          */
/* ------------------------------------------------------------------ */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Boda')
    .addItem('Rellenar códigos que falten', 'rellenarTodo')
    .addToUi();
}

function onEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet();
  var nombre = sh.getName();
  if (nombre === H.inv && e.range.getColumn() <= 4) rellenarInvitados_(sh, e.range.getRow(), e.range.getLastRow());
  if (nombre === H.gru && e.range.getColumn() === 1) rellenarGrupos_(sh, e.range.getRow(), e.range.getLastRow());
}

function rellenarTodo() {
  var ss = SpreadsheetApp.getActive();
  var inv = ss.getSheetByName(H.inv), gru = ss.getSheetByName(H.gru);
  rellenarGrupos_(gru, 2, Math.max(2, gru.getLastRow()));
  rellenarInvitados_(inv, 2, Math.max(2, inv.getLastRow()));
}

function rellenarInvitados_(sh, r0, r1) {
  r0 = Math.max(2, r0);
  if (r1 < r0) return;
  var rango = sh.getRange(r0, 1, r1 - r0 + 1, 5);
  var v = rango.getValues();
  var usados = codigosUsados_();
  var colB = [], colC = [], colE = [], cambia = false;
  v.forEach(function (fila) {
    var etiqueta = String(fila[0]).trim();
    var b = fila[1], c = fila[2], code = fila[4];
    if (etiqueta) {
      if (!String(b).trim()) { b = personasDe_(etiqueta).join(', '); cambia = true; }
      if (!String(c).trim()) { c = 'No'; cambia = true; }
      if (!String(code).trim()) { code = nuevoCodigo_(etiqueta, usados); cambia = true; }
    }
    colB.push([b]); colC.push([c]); colE.push([code]);
  });
  if (!cambia) return;
  sh.getRange(r0, 2, v.length, 1).setValues(colB);
  sh.getRange(r0, 3, v.length, 1).setValues(colC);
  sh.getRange(r0, 5, v.length, 1).setValues(colE);
}

function rellenarGrupos_(sh, r0, r1) {
  r0 = Math.max(2, r0);
  if (r1 < r0) return;
  var v = sh.getRange(r0, 1, r1 - r0 + 1, 2).getValues();
  var usados = codigosUsados_();
  var cambia = false;
  var colB = v.map(function (fila) {
    var nombre = String(fila[0]).trim(), code = fila[1];
    if (nombre && !String(code).trim()) { code = nuevoCodigo_(nombre, usados); cambia = true; }
    return [code];
  });
  if (cambia) sh.getRange(r0, 2, v.length, 1).setValues(colB);
}

function codigosUsados_() {
  var ss = libro_();
  var usados = {};
  [[H.inv, 5], [H.gru, 2]].forEach(function (x) {
    var sh = ss.getSheetByName(x[0]);
    var n = sh ? sh.getLastRow() : 0;
    if (n < 2) return;
    sh.getRange(2, x[1], n - 1, 1).getValues().forEach(function (r) {
      var c = String(r[0]).trim().toLowerCase();
      if (c) usados[c] = true;
    });
  });
  return usados;
}

var VACIAS = { y: 1, e: 1, de: 1, del: 1, la: 1, las: 1, el: 1, los: 1, con: 1 };

function nuevoCodigo_(texto, usados) {
  var palabras = sinAcentos_(texto).toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w && !VACIAS[w]; });
  var base = '';
  for (var k = 0; k < palabras.length; k++) {
    var siguiente = base ? base + '-' + palabras[k] : palabras[k];
    if (siguiente.length > 20 && base) break;
    base = siguiente.slice(0, 20);
  }
  base = base || 'invitacion';
  var code;
  do {
    var r = '';
    for (var i = 0; i < 4; i++) r += ALFABETO.charAt(Math.floor(Math.random() * ALFABETO.length));
    code = base + '-' + r;
  } while (usados[code]);
  usados[code] = true;
  return code;
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

function personasDe_(etiqueta) {
  return String(etiqueta)
    .split(/\s*,\s*|\s+y\s+|\s+e\s+|\s*&\s*/i)
    .map(function (s) { return s.trim(); })
    .filter(String);
}

function limpiar_(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 60);
}

function texto_(s, max) {
  var t = String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max || 200);
  if (/^[=+\-@]/.test(t)) t = "'" + t; // que nadie pueda colar una fórmula en la hoja
  return t;
}

function lista_(a) {
  return (Array.isArray(a) ? a : []).map(function (x) { return String(x).trim(); }).filter(String).slice(0, 20);
}

function sinAcentos_(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ñ/gi, 'n');
}

function normal_(s) {
  return sinAcentos_(String(s)).toLowerCase().replace(/\s+/g, ' ').trim();
}

/* Las fórmulas están escritas con comas, como en inglés. Si la hoja usa punto y coma
   (configuración regional de España), se traducen antes de guardarlas. */
var SEPARADOR_ = null;

function f_(formula) {
  if (SEPARADOR_ === null) {
    var prueba = libro_().getSheetByName(H.aju).getRange('D1');
    prueba.setFormula('=SUM(1,2)');
    SpreadsheetApp.flush();
    SEPARADOR_ = prueba.getValue() === 3 ? ',' : ';';
    prueba.clearContent();
  }
  if (SEPARADOR_ === ',') return formula;
  var out = '', pila = [], enTexto = false;
  for (var i = 0; i < formula.length; i++) {
    var ch = formula.charAt(i);
    if (ch === '"') { enTexto = !enTexto; out += ch; continue; }
    if (!enTexto) {
      if (ch === '(' || ch === '{') pila.push(ch);
      else if (ch === ')' || ch === '}') pila.pop();
      else if (ch === ',') { out += pila[pila.length - 1] === '{' ? '\\' : ';'; continue; }
    }
    out += ch;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Preparar la hoja (se ejecuta una sola vez)                          */
/* ------------------------------------------------------------------ */

function configurar() {
  var ss = SpreadsheetApp.getActive();
  var ya = ss.getSheetByName(H.inv);
  if (ya && ya.getLastRow() > 5) {
    throw new Error('La hoja ya tiene invitados: no la vuelvo a preparar para no borrar nada.');
  }
  ss.rename('Boda · Invitados y confirmaciones');
  ss.setSpreadsheetTimeZone('Europe/Madrid');
  PropertiesService.getScriptProperties().setProperty('LIBRO', ss.getId());

  var TINTA = '#3A211C', ROSA = '#F7C5D3', CREMA = '#FCEBDD', GRIS = '#F3F0EC', GRIS_TXT = '#6B5A55';

  function crear(nombre, pos) {
    var sh = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
    sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) { p.remove(); });
    sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).clearDataValidations();
    sh.showColumns(1, sh.getMaxColumns());
    ss.setActiveSheet(sh);
    ss.moveActiveSheet(pos);
    return sh;
  }
  function cabecera(sh, titulos, colorUsuario, nUsuario) {
    sh.getRange(1, 1, 1, titulos.length).setValues([titulos])
      .setFontWeight('bold').setFontColor(TINTA).setVerticalAlignment('middle').setWrap(true);
    sh.getRange(1, 1, 1, nUsuario).setBackground(colorUsuario);
    if (titulos.length > nUsuario) sh.getRange(1, nUsuario + 1, 1, titulos.length - nUsuario).setBackground('#E7E1DA');
    sh.setFrozenRows(1);
    sh.setRowHeight(1, 46);
  }
  function auto(sh, col, filas) {
    sh.getRange(2, col, filas, 1).setBackground(GRIS).setFontColor(GRIS_TXT);
  }
  function aviso(sh, a1, texto) {
    var p = sh.getRange(a1).protect();
    p.setDescription(texto);
    p.setWarningOnly(true);
  }

  // Ajustes
  var aju = crear(H.aju, 1);
  aju.clear();
  aju.getRange('A1:B1').setValues([['Ajuste', 'Valor']]).setFontWeight('bold').setBackground(ROSA).setFontColor(TINTA);
  aju.getRange('A2:A6').setValues([
    ['Dirección de la web'],
    ['Número de cuenta (solo se ve en los enlaces personales)'],
    ['Mensaje de WhatsApp · una persona'],
    ['Mensaje de WhatsApp · pareja o familia'],
    ['Mensaje de WhatsApp · grupo']
  ]).setFontWeight('bold').setVerticalAlignment('top').setWrap(true);
  aju.getRange('B2:B6').setValues([
    ['https://alejandroorzaez-wedding.github.io/'],
    [''],
    ['¡Hola, {nombre}! 💛 Nos casamos el sábado 19 de junio de 2027 y nos encantaría que vinieras. En este enlace tienes toda la información y puedes confirmar:\n{enlace}\n\nElena y Alejandro'],
    ['¡Hola, {nombre}! 💛 Nos casamos el sábado 19 de junio de 2027 y nos encantaría que vinierais. En este enlace tenéis toda la información y podéis confirmar:\n{enlace}\n\nElena y Alejandro'],
    ['¡Hola, {nombre}! 💛 Nos casamos el sábado 19 de junio de 2027 y nos encantaría que vinierais. Este enlace es para todo el grupo: cada uno busca su nombre y confirma.\n{enlace}\n\nElena y Alejandro']
  ]).setWrap(true).setVerticalAlignment('top');
  aju.setColumnWidth(1, 260);
  aju.setColumnWidth(2, 560);
  aju.getRange('A8').setValue('En los mensajes, {nombre} se cambia por el nombre de la invitación y {enlace} por su enlace.').setFontColor(GRIS_TXT);

  // Grupos
  var gru = crear(H.gru, 1);
  gru.clear();
  cabecera(gru, ['Nombre del grupo', 'Código', 'Enlace del grupo', 'Enviar por WhatsApp', 'Invitaciones', 'Han respondido'], CREMA, 1);
  gru.getRange('C1').setFormula(f_('={"Enlace del grupo";ARRAYFORMULA(IF(B2:B="",,Ajustes!$B$2&"?g="&B2:B))}'));
  gru.getRange('D1').setFormula(f_('={"Enviar por WhatsApp";ARRAYFORMULA(IF(B2:B="",,HYPERLINK("https://wa.me/?text="&ENCODEURL(SUBSTITUTE(SUBSTITUTE(Ajustes!$B$6,"{nombre}",A2:A),"{enlace}",C2:C)),"Abrir WhatsApp")))}'));
  gru.getRange('E1').setFormula(f_('={"Invitaciones";ARRAYFORMULA(IF(A2:A="",,COUNTIF(Invitados!D2:D,A2:A)))}'));
  gru.getRange('F1').setFormula(f_('={"Han respondido";ARRAYFORMULA(IF(A2:A="",,COUNTIFS(Invitados!D2:D,A2:A,Invitados!H2:H,"<>' + PENDIENTE + '")))}'));
  [220, 170, 330, 160, 110, 130].forEach(function (w, i) { gru.setColumnWidth(i + 1, w); });
  auto(gru, 2, 199); auto(gru, 3, 199); auto(gru, 4, 199); auto(gru, 5, 199); auto(gru, 6, 199);
  aviso(gru, 'B:F', 'Estas columnas se rellenan solas.');

  // Invitados
  var inv = crear(H.inv, 1);
  inv.clear();
  cabecera(inv, [
    'Invitación (cómo les saludamos)',
    'Personas (separadas por comas)',
    '¿Puede traer acompañante?',
    'Grupo (opcional)',
    'Código',
    'Enlace',
    'Enviar por WhatsApp',
    'Respuesta'
  ], ROSA, 4);
  inv.getRange('F1').setFormula(f_('={"Enlace";ARRAYFORMULA(IF(E2:E="",,Ajustes!$B$2&"?c="&E2:E))}'));
  inv.getRange('G1').setFormula(f_('={"Enviar por WhatsApp";ARRAYFORMULA(IF(E2:E="",,HYPERLINK("https://wa.me/?text="&ENCODEURL(SUBSTITUTE(SUBSTITUTE(IF(REGEXMATCH(B2:B,","),Ajustes!$B$5,Ajustes!$B$4),"{nombre}",A2:A),"{enlace}",F2:F)),"Abrir WhatsApp")))}'));
  inv.getRange('H1').setFormula(f_('={"Respuesta";ARRAYFORMULA(IF(E2:E="",,IFERROR(VLOOKUP(E2:E,{Respuestas!B2:B,Respuestas!E2:E},2,FALSE),"' + PENDIENTE + '")))}'));
  [240, 220, 120, 170, 170, 330, 160, 190].forEach(function (w, i) { inv.setColumnWidth(i + 1, w); });
  inv.getRange('C2:C500').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Sí', 'No'], true).setAllowInvalid(false).build());
  inv.getRange('D2:D500').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(gru.getRange('A2:A200'), true).setAllowInvalid(false).build());
  auto(inv, 5, 499); auto(inv, 6, 499); auto(inv, 7, 499); auto(inv, 8, 499);
  aviso(inv, 'E:H', 'Estas columnas se rellenan solas. El código no se cambia: es lo que hace funcionar el enlace.');

  // Respuestas
  var res = crear(H.res, 4);
  res.clear();
  cabecera(res, ['Fecha', 'Código', 'Invitación', 'Grupo', 'Respuesta', 'Quiénes vienen', 'Adultos', 'Acompañante', 'Niños', 'Nombres y edades de los niños', 'Alergias o embarazos', 'Mensaje', 'Veces que han respondido', 'Datos (no tocar)'], CREMA, 14);
  res.getRange('A2:A').setNumberFormat('d/m/yyyy H:mm');
  [130, 150, 190, 150, 170, 200, 70, 150, 60, 220, 240, 280, 90, 80].forEach(function (w, i) { res.setColumnWidth(i + 1, w); });
  res.hideColumns(14);
  aviso(res, 'A:N', 'Las respuestas llegan solas desde la web. Si cambias algo aquí, la web lo enseñará así.');

  // Canciones
  var can = crear(H.can, 5);
  can.clear();
  cabecera(can, ['Fecha', 'Canción', 'Quién la pide', 'Código'], CREMA, 4);
  can.getRange('A2:A').setNumberFormat('d/m/yyyy H:mm');
  [130, 320, 200, 170].forEach(function (w, i) { can.setColumnWidth(i + 1, w); });

  // Resumen
  var sum = crear(H.sum, 6);
  sum.clear();
  sum.getRange('A1:B1').setValues([['Resumen', '']]).setFontWeight('bold').setBackground(ROSA).setFontColor(TINTA);
  var filas = [
    ['Invitaciones creadas', '=COUNTA(Invitados!E2:E)'],
    ['Han respondido', '=COUNTA(Respuestas!B2:B)'],
    ['Pendientes de responder', '=B2-B3'],
    ['Adultos que vienen', '=SUM(Respuestas!G2:G)'],
    ['Niños que vienen', '=SUM(Respuestas!I2:I)'],
    ['Total de personas que vienen', '=B5+B6'],
    ['Invitaciones que no pueden venir', '=COUNTIF(Respuestas!E2:E,"❌*")'],
    ['Respuestas con alergias o embarazos', '=COUNTIF(Respuestas!K2:K,"?*")'],
    ['Canciones sugeridas', '=COUNTA(Canciones!B2:B)']
  ];
  sum.getRange(2, 1, filas.length, 2).setValues(filas.map(function (r) { return [r[0], f_(r[1])]; }));
  sum.getRange(2, 1, filas.length, 1).setFontWeight('bold');
  sum.getRange(2, 2, filas.length, 1).setHorizontalAlignment('left').setFontSize(13);
  sum.setColumnWidth(1, 300);
  sum.setColumnWidth(2, 120);

  // Cómo funciona
  var ayu = crear(H.ayu, 7);
  ayu.clear();
  var pasos = [
    ['Cómo crear un enlace personalizado'],
    ['1. En «Invitados», escribe en la columna A cómo queréis saludarles (por ejemplo «Laura y Dani») y pulsa Intro.'],
    ['2. Solo con eso aparecen su código, su enlace y el botón «Abrir WhatsApp» con el mensaje ya escrito. Elige el contacto y envía.'],
    ['3. Si es una persona sola que puede venir con alguien, pon «Sí» en «¿Puede traer acompañante?».'],
    ['4. Si la invitación es de una familia (por ejemplo «Familia García»), escribe sus nombres en «Personas», separados por comas.'],
    [''],
    ['Grupos de amigos'],
    ['5. En «Grupos», escribe el nombre del grupo. Después, en «Invitados», elige ese grupo en la columna «Grupo» de cada pareja o persona del grupo.'],
    ['6. Mandad al grupo su «Enlace del grupo»: cada uno busca su nombre en la web y confirma por su cuenta.'],
    [''],
    ['Respuestas'],
    ['7. Las confirmaciones llegan solas a «Respuestas» y la columna «Respuesta» de «Invitados» se actualiza. Las canciones llegan a «Canciones».'],
    ['8. Si alguien cambia de planes, vuelve a abrir su enlace y cambia la respuesta: se actualiza su misma fila.'],
    ['9. En «Resumen» tenéis los totales.'],
    [''],
    ['Cosas a tener en cuenta'],
    ['· Las columnas grises se rellenan solas: no escribáis en ellas.'],
    ['· Podéis cambiar el nombre de una invitación cuando queráis, pero no su código: es lo que hace funcionar el enlace.'],
    ['· El número de cuenta y los mensajes de WhatsApp se cambian en «Ajustes».'],
    ['· Si pegáis muchos nombres de golpe y no sale algún código, usad el menú Boda → Rellenar códigos que falten.'],
    ['· No cambiéis el nombre de las pestañas.']
  ];
  ayu.getRange(1, 1, pasos.length, 1).setValues(pasos).setWrap(true).setVerticalAlignment('top');
  ayu.setColumnWidth(1, 820);
  ayu.getRange('A1').setFontSize(16).setFontWeight('bold').setFontColor(TINTA);
  ['A7', 'A11', 'A16'].forEach(function (a) { ayu.getRange(a).setFontSize(13).setFontWeight('bold').setFontColor(TINTA); });

  // Orden de las pestañas y limpieza de la hoja vacía del principio
  [H.inv, H.gru, H.res, H.can, H.sum, H.ayu, H.aju].forEach(function (n, i) {
    ss.setActiveSheet(ss.getSheetByName(n));
    ss.moveActiveSheet(i + 1);
  });
  ss.getSheets().forEach(function (sh) {
    if ([H.inv, H.gru, H.res, H.can, H.aju, H.sum, H.ayu].indexOf(sh.getName()) < 0 && ss.getSheets().length > 1) ss.deleteSheet(sh);
  });

  // Ejemplos para probar (se pueden borrar)
  gru.getRange('A2').setValue('Grupo de prueba');
  inv.getRange('A2:D5').setValues([
    ['Elena y Alejandro (prueba)', 'Elena, Alejandro', 'No', ''],
    ['Invitado de prueba con acompañante', 'Invitado de prueba', 'Sí', ''],
    ['Pareja de prueba del grupo', 'Ana, Bruno', 'No', 'Grupo de prueba'],
    ['Persona de prueba del grupo', 'Carla', 'No', 'Grupo de prueba']
  ]);
  rellenarTodo();
  ss.setActiveSheet(inv);
}
