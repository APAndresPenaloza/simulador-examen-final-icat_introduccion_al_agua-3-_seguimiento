/* Interfaz del simulador: inicio, examen, calificación, historial. Sin dependencias externas. */
(function () {
  'use strict';
  const { banco: B, examen: X, figuras: F } = window.ICAT;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (t) => String(t === undefined || t === null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtPts = (x) => { const d = Math.round(x * 100); return X.fmt(d / 100, d % 100 === 0 ? 0 : d % 10 === 0 ? 1 : 2); };
  const ptsTxt = (x) => fmtPts(x) + (Math.abs(x - 1) < 1e-9 ? ' punto' : ' puntos');
  const recortar = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
  const mmss = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(x).padStart(2, '0'); };

  // Almacenamiento local (puede no existir: modo privado, iframes).
  const K_PROG = 'icat-sim-progreso-v1', K_HIST = 'icat-sim-historial-v1';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* sin almacenamiento */ } },
  };

  const NIVELES = {
    1: { titulo: 'Nivel ×1 · Base', sub: 'Como la versión VB', desc: 'Misma estructura y dificultad del examen VB: seis desafíos y 100 puntos. Cambian los datos, los errores del tren y las letras del mapa.' },
    2: { titulo: 'Nivel ×2 · Doble', sub: 'Doble de difícil', desc: 'Interpolación en la curva de duración, criterio de Tennant, temporada turística, déficit por meses y recorte de los regantes; retorno de riego e intrusión año a año; población flotante, pérdidas, cloro = demanda + residual y mezcla de aguas; cinco errores en el tren.' },
    3: { titulo: 'Nivel ×3 · Triple', sub: 'Triple de difícil', desc: 'Tres criterios de caudal ambiental, garantía del 85 % y acuerdo con regantes; recarga gestionada, horas de bombeo y recuperación del acuífero; curva horaria con curva de masa y horizonte de la planta; seis o siete errores en el tren y entidades por escenario.' },
  };

  let S = null, EX = null, MAPA = {}, reloj = null, tGuardar = null;

  // ====================== Inicio ======================
  function pintarInicio() {
    $('#niveles').innerHTML = [1, 2, 3].map((n) => `<label class="nivel-card"><input type="radio" name="nivel" value="${n}" ${n === 1 ? 'checked' : ''}>
      <span class="nc-cab"><b>${NIVELES[n].titulo}</b><small>${NIVELES[n].sub}</small></span><span class="nc-desc">${NIVELES[n].desc}</span></label>`).join('');
    $('#semilla').value = semillaAzar();
    const prog = store.get(K_PROG, null);
    const box = $('#en-curso');
    if (prog && !prog.entregado) {
      const min = Math.round((Date.now() - prog.inicio) / 60000);
      box.innerHTML = `<div><b>Tienes un examen en curso</b><br><small>${NIVELES[prog.nivel].titulo} · semilla ${prog.semilla} · ${prog.modo === 'practica' ? 'práctica' : 'examen'} · iniciado hace ${min} min</small></div>
        <div class="acc"><button class="btn" data-acc="continuar">Continuar</button><button class="btn sec" data-acc="descartar">Descartar</button></div>`;
      box.hidden = false;
    } else box.hidden = true;
    pintarHistorial();
  }

  function pintarHistorial() {
    const h = store.get(K_HIST, []);
    const box = $('#historial');
    if (!h.length) { box.innerHTML = '<p class="vacio">Aún no has presentado simulacros en este navegador.</p>'; return; }
    box.innerHTML = `<div class="tabla-scroll"><table class="t-hist"><thead><tr><th>Fecha</th><th>Nivel</th><th>Modo</th><th>Semilla</th><th>Puntaje</th><th>Nota</th><th>Tiempo</th><th></th></tr></thead><tbody>
      ${h.slice().reverse().map((r) => `<tr><td>${esc(new Date(r.fecha).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }))}</td><td>×${r.nivel}</td><td>${r.modo === 'practica' ? 'Práctica' : 'Examen'}</td><td>${r.semilla}</td>
        <td><b>${X.fmt(r.total, 1)}</b></td><td class="${r.total >= 60 ? 'apr' : 'rep'}">${X.fmt(r.total / 20, 1)}</td><td>${r.min} min</td>
        <td><button class="btn mini sec" data-acc="repetir-hist" data-n="${r.nivel}" data-s="${r.semilla}">Repetir</button></td></tr>`).join('')}</tbody></table></div>
      <p class="prom">Promedio por nivel: ${[1, 2, 3].map((n) => { const v = h.filter((r) => r.nivel === n); return v.length ? `×${n}: <b>${X.fmt(v.reduce((a, r) => a + r.total, 0) / v.length, 1)}</b> (${v.length})` : null; }).filter(Boolean).join(' · ')}</p>`;
  }

  const semillaAzar = () => 1000 + Math.floor(Math.random() * 99000);

  function leerInicio() {
    const nivel = Number(($('input[name="nivel"]:checked') || {}).value || 1);
    const modo = ($('input[name="modo"]:checked') || {}).value || 'examen';
    const minutos = Number($('#tiempo').value);
    let semilla = parseInt($('#semilla').value, 10);
    if (!(semilla > 0)) semilla = semillaAzar();
    return { nivel, modo, minutos, semilla };
  }

  function comenzar(o) {
    const prog = store.get(K_PROG, null);
    const ir = () => { store.del(K_PROG); iniciar(nuevoEstado(o.nivel, o.semilla, o.modo, o.minutos)); };
    if (prog && !prog.entregado && !o.sinPreguntar) confirmar('Tienes un examen en curso. Si empiezas otro, se pierden sus respuestas.', 'Empezar otro', ir);
    else ir();
  }

  function nuevoEstado(nivel, semilla, modo, minutos) {
    return { v: 1, nivel, semilla, modo, minutos, inicio: Date.now(), fin: null, resp: {}, rev: {}, comprobados: {}, entregado: false, histId: null };
  }

  // ====================== Examen ======================
  function iniciar(estado) {
    S = estado;
    EX = X.generar(S.nivel, S.semilla);
    MAPA = {};
    EX.desafios.forEach((d) => d.items.forEach((it) => (MAPA[it.id] = it)));
    pintarExamen();
    restaurar();
    mostrar('examen');
    if (S.entregado) entregar(true); else arrancarReloj();
    guardar();
  }

  function mostrar(cual) {
    $('#inicio').hidden = cual !== 'inicio';
    $('#examen').hidden = cual !== 'examen';
    $('#barra').hidden = cual !== 'examen';
    if (cual === 'inicio') { pararReloj(); pintarInicio(); }
    window.scrollTo(0, 0);
  }

  function pintarExamen() {
    let html = `<div class="aviso-datos">${EX.nombre} · semilla <b>${S.semilla}</b>. Los datos de los casos son hipotéticos y cambian con cada semilla; el examen real puede plantear otras preguntas.</div>`;
    for (const caso of EX.casos) {
      html += `<section class="caso"><h2>${esc(caso.titulo)}</h2>${caso.html}`;
      for (const ds of EX.desafios.filter((d) => d.caso === caso.id)) {
        html += `<section class="desafio" id="${ds.id}"><h3>${esc(ds.titulo)} <span class="pts-des">${ptsTxt(ds.puntos)}</span></h3><div class="intro">${ds.html}</div>`;
        ds.items.forEach((it, i) => (html += pintarItem(it, `${ds.id.slice(1)}.${i + 1}`)));
        html += '</section>';
      }
      html += '</section>';
    }
    $('#contenido').innerHTML = html;
    const ancho = Math.min(window.innerWidth || 1080, 1080) - 80;
    const cols = ancho < 520 ? 2 : ancho < 780 ? 3 : 5;
    $$('#contenido .figura').forEach((f) => (f.innerHTML = f.dataset.fig === 'tren' ? F.tren(EX.figuras.tren, cols) : F.mapa(EX.figuras.mapa)));
    $('#barra-info').textContent = `${NIVELES[S.nivel].titulo} · semilla ${S.semilla} · ${S.modo === 'practica' ? 'práctica' : 'examen'}`;
    $('#indice').innerHTML = EX.desafios.map((d) => `<a href="#${d.id}">${d.id}</a>`).join('');
    $('#resumen').hidden = true; $('#resumen').innerHTML = '';
    $('#btn-entregar').hidden = false;
    $('.fin-examen').hidden = false;
    $('#btn-entregar').textContent = S.modo === 'practica' ? 'Terminar y calificar' : 'Entregar';
    actualizarOrden();
  }

  function pintarItem(it, num) {
    const nm = 'n-' + it.id;
    let r = '';
    if (it.tipo === 'num') r = `<div class="campo-num"><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="Respuesta ${num}" placeholder="valor"><span class="unidad">${esc(it.unidad || '')}</span></div>`;
    else if (it.tipo === 'opc') r = `<div class="opciones">${it.opciones.map((o, i) => `<label class="op" data-i="${i}"><input type="radio" name="${nm}" value="${i}"><span>${esc(o)}</span></label>`).join('')}</div>`;
    else if (it.tipo === 'multi') r = `<div class="opciones ${it.opciones.length > 8 ? 'rejilla' : ''}">${it.opciones.map((o, i) => `<label class="op" data-i="${i}"><input type="checkbox" value="${i}"><span>${esc(o)}</span></label>`).join('')}</div>`;
    else if (it.tipo === 'tabla') r = pintarTabla(it);
    else if (it.tipo === 'texto') r = `<textarea rows="7" aria-label="Respuesta ${num}" placeholder="Escriba aquí (máximo ${it.limite} palabras)"></textarea><div class="contador"><span class="n">0</span> / ${it.limite} palabras</div>`;
    else if (it.tipo === 'auditoria') r = pintarAuditoria(it);
    else if (it.tipo === 'prior') r = pintarPrior(it);
    const comprobar = S.modo === 'practica' ? '<div class="acciones-item"><button type="button" class="btn sec mini" data-accion="comprobar">Comprobar</button></div>' : '';
    return `<div class="item" data-id="${it.id}" data-tipo="${it.tipo}"><div class="item-cab"><span class="item-num">${num}</span><span class="item-pts">${ptsTxt(it.puntos)}</span></div>
      <div class="enun">${it.enun}</div><div class="resp">${r}</div>${comprobar}<div class="fb" hidden></div></div>`;
  }

  function pintarTabla(it) {
    const largas = it.columnas.map((c) => c.opciones.some((o) => o.length > 34));
    const LET = 'abcdefghijklmnopqrstuvwxyz';
    let ley = '';
    it.columnas.forEach((c, j) => { if (largas[j]) ley += `<div class="leyenda"><b>${esc(c.titulo)}</b><ol type="a">${c.opciones.map((o) => `<li>${esc(o)}</li>`).join('')}</ol></div>`; });
    const sel = (r, j) => { const c = it.columnas[j]; return `<select data-r="${r}" data-c="${j}" aria-label="${esc(c.titulo)}"><option value="">—</option>${c.opciones.map((o, k) => `<option value="${k}">${largas[j] ? LET[k] + ') ' + esc(recortar(o, 46)) : esc(o)}</option>`).join('')}</select>`; };
    return `${ley}<div class="tabla-scroll"><table class="t-resp"><thead><tr><th></th>${it.columnas.map((c) => `<th>${esc(c.titulo)}</th>`).join('')}</tr></thead><tbody>
      ${it.filas.map((f, r) => `<tr><th>${f.etiqueta}</th>${it.columnas.map((c, j) => `<td>${sel(r, j)}<div class="corr"></div></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function pintarAuditoria(it) {
    const P = it.principios, C = it.correcciones;
    const ley = `<div class="leyendas"><div class="leyenda"><b>Principios</b><ol class="sin">${P.map((p, i) => `<li><b>P${i + 1}.</b> ${esc(p.t)}</li>`).join('')}</ol></div>
      <div class="leyenda"><b>Correcciones</b><ol class="sin">${C.map((c, i) => `<li><b>C${i + 1}.</b> ${esc(c.t)}</li>`).join('')}</ol></div></div>`;
    const filas = it.bloques.map((b) => `<tr data-cod="${b.cod}"><th><b>${b.cod}</b> ${esc(b.texto)}<div class="corr"></div></th>
      <td><select data-f="estado" aria-label="Estado de ${b.cod}"><option value="">—</option><option value="ok">Correcto</option><option value="mal">Inconsistente</option></select></td>
      <td><select data-f="principio" disabled aria-label="Principio de ${b.cod}"><option value="">—</option>${P.map((p, i) => `<option value="${p.k}">P${i + 1}. ${esc(recortar(p.t, 40))}</option>`).join('')}</select></td>
      <td><select data-f="correccion" disabled aria-label="Corrección de ${b.cod}"><option value="">—</option>${C.map((c, i) => `<option value="${c.k}">C${i + 1}. ${esc(recortar(c.t, 40))}</option>`).join('')}</select></td></tr>`).join('');
    const falt = `<p class="sub">¿Falta algún componente en el sistema? Marque todos los que falten.</p><div class="opciones">${it.faltantesOpciones.map((o, i) => `<label class="op" data-i="${i}"><input type="checkbox" data-f="faltante" value="${i}"><span>${esc(o)}</span></label>`).join('')}</div>`;
    return `${ley}<div class="tabla-scroll"><table class="t-aud"><thead><tr><th>Bloque</th><th>Estado</th><th>Principio que se incumple</th><th>Corrección</th></tr></thead><tbody>${filas}</tbody></table></div>${falt}`;
  }

  function pintarPrior(it) {
    const nm = 'n-' + it.id;
    return `<p class="sub">Criterio de priorización</p><div class="opciones">${it.criterios.map((c, i) => `<label class="op" data-g="criterio" data-i="${i}"><input type="radio" name="${nm}-c" data-f="criterio" value="${i}"><span>${esc(c)}</span></label>`).join('')}</div>
      <p class="sub">Orden de criticidad de los bloques que marcó como inconsistentes (1 = más crítico)</p><div class="orden-lista"></div>
      <p class="sub">Elemento que parece incompleto pero es aceptable</p><select data-f="aceptable" aria-label="Elemento aceptable"><option value="">—</option>${it.bloques.map((b) => `<option value="${b.cod}">${b.cod} · ${esc(recortar(b.texto, 60))}</option>`).join('')}</select>
      <p class="sub">Recomendación a la Mesa</p><div class="opciones">${it.recomendaciones.map((c, i) => `<label class="op" data-g="recom" data-i="${i}"><input type="radio" name="${nm}-r" data-f="recomendacion" value="${i}"><span>${esc(c)}</span></label>`).join('')}</div>`;
  }

  const itemEl = (id) => $(`.item[data-id="${id}"]`);

  function bloquearItem(el) {
    $$('input, select, textarea', el).forEach((i) => { if (i.dataset.rub === undefined) i.disabled = true; });
    const b = $('[data-accion="comprobar"]', el); if (b) b.hidden = true;
  }

  function actualizarOrden() {
    const el = itemEl('D1.prior'); if (!el) return;
    if ((S.comprobados || {})['D1.prior'] && $('.orden-lista', el).children.length) return;
    const aud = S.resp['D1.aud'] || { estados: {} };
    const pr = S.resp['D1.prior'] || {};
    const marc = MAPA['D1.aud'].bloques.filter((b) => aud.estados[b.cod] === 'mal');
    const box = $('.orden-lista', el);
    if (!marc.length) { box.innerHTML = '<p class="vacio">Primero marque bloques como «Inconsistente» en el punto anterior.</p>'; return; }
    box.innerHTML = marc.map((b) => `<label class="orden"><input type="number" min="1" max="${marc.length}" step="1" inputmode="numeric" data-f="orden" data-cod="${b.cod}" value="${esc((pr.orden || {})[b.cod] || '')}" ${S.entregado ? 'disabled' : ''}><span><b>${b.cod}</b> ${esc(b.texto)}</span></label>`).join('');
  }

  function habilitarAud(el) {
    $$('tr[data-cod]', el).forEach((tr) => {
      const mal = $('[data-f="estado"]', tr).value === 'mal';
      $$('[data-f="principio"], [data-f="correccion"]', tr).forEach((s) => { s.disabled = !mal || S.entregado; if (!mal) s.value = ''; });
    });
  }

  function contar(it, el) {
    const n = X.palabras($('textarea', el).value);
    const c = $('.contador', el);
    $('.n', c).textContent = n;
    c.classList.toggle('exceso', n > it.limite);
  }

  function leer(it, el) {
    switch (it.tipo) {
      case 'num': return $('input', el).value;
      case 'opc': { const r = $('input:checked', el); return r ? Number(r.value) : null; }
      case 'multi': return $$('input:checked', el).map((i) => Number(i.value));
      case 'tabla': return it.filas.map((f, r) => it.columnas.map((c, j) => { const v = $(`select[data-r="${r}"][data-c="${j}"]`, el).value; return v === '' ? -1 : Number(v); }));
      case 'texto': return $('textarea', el).value;
      case 'auditoria': {
        const R = { estados: {}, principio: {}, correccion: {}, faltantes: [] };
        $$('tr[data-cod]', el).forEach((tr) => {
          const c = tr.dataset.cod, e = $('[data-f="estado"]', tr).value, p = $('[data-f="principio"]', tr).value, k = $('[data-f="correccion"]', tr).value;
          if (e) R.estados[c] = e; if (p) R.principio[c] = p; if (k) R.correccion[c] = k;
        });
        R.faltantes = $$('[data-f="faltante"]:checked', el).map((i) => Number(i.value));
        return R;
      }
      case 'prior': {
        const cr = $('[data-f="criterio"]:checked', el), rc = $('[data-f="recomendacion"]:checked', el), orden = {};
        $$('[data-f="orden"]', el).forEach((i) => { if (i.value) orden[i.dataset.cod] = Number(i.value); });
        return { criterio: cr ? Number(cr.value) : null, recomendacion: rc ? Number(rc.value) : null, aceptable: $('[data-f="aceptable"]', el).value || null, orden };
      }
    }
    return null;
  }

  function escribir(it, el, v) {
    if (v === undefined || v === null) return;
    switch (it.tipo) {
      case 'num': $('input', el).value = v; break;
      case 'opc': { const r = $(`input[value="${v}"]`, el); if (r) r.checked = true; break; }
      case 'multi': $$('input', el).forEach((i) => (i.checked = v.includes(Number(i.value)))); break;
      case 'tabla': v.forEach((fila, r) => fila.forEach((x, j) => { const s = $(`select[data-r="${r}"][data-c="${j}"]`, el); if (s) s.value = x >= 0 ? String(x) : ''; })); break;
      case 'texto': $('textarea', el).value = v; contar(it, el); break;
      case 'auditoria':
        $$('tr[data-cod]', el).forEach((tr) => { const c = tr.dataset.cod; $('[data-f="estado"]', tr).value = v.estados[c] || ''; $('[data-f="principio"]', tr).value = (v.principio || {})[c] || ''; $('[data-f="correccion"]', tr).value = (v.correccion || {})[c] || ''; });
        $$('[data-f="faltante"]', el).forEach((i) => (i.checked = (v.faltantes || []).includes(Number(i.value))));
        habilitarAud(el); break;
      case 'prior': {
        if (v.criterio !== null && v.criterio !== undefined) { const r = $(`[data-f="criterio"][value="${v.criterio}"]`, el); if (r) r.checked = true; }
        if (v.recomendacion !== null && v.recomendacion !== undefined) { const r = $(`[data-f="recomendacion"][value="${v.recomendacion}"]`, el); if (r) r.checked = true; }
        $('[data-f="aceptable"]', el).value = v.aceptable || ''; break;
      }
    }
  }

  function completa(it, v) {
    if (v === undefined || v === null) return false;
    switch (it.tipo) {
      case 'num': return String(v).trim() !== '';
      case 'opc': return v !== null;
      case 'multi': return v.length > 0;
      case 'tabla': return v.every((f) => f.every((x) => x >= 0));
      case 'texto': return X.palabras(v) > 0;
      case 'auditoria': return it.bloques.every((b) => v.estados[b.cod]);
      case 'prior': return v.criterio !== null && v.recomendacion !== null && !!v.aceptable;
    }
    return false;
  }

  function restaurar() {
    for (const it of Object.values(MAPA)) { const el = itemEl(it.id); escribir(it, el, S.resp[it.id]); el.classList.toggle('respondida', completa(it, S.resp[it.id])); }
    actualizarOrden();
    if (S.modo === 'practica' && !S.entregado) for (const id of Object.keys(S.comprobados || {})) if (MAPA[id]) { retro(MAPA[id], itemEl(id), calificarItem(MAPA[id])); bloquearItem(itemEl(id)); }
    progreso();
  }

  function progreso() {
    const items = Object.values(MAPA);
    const n = items.filter((it) => completa(it, S.resp[it.id])).length;
    $('#barra-prog').textContent = `${n}/${items.length}`;
    $('#barra-prog-bar').style.width = (100 * n) / items.length + '%';
    return { n, total: items.length };
  }

  function guardar() { if (S) store.set(K_PROG, S); }
  function guardarPronto() { clearTimeout(tGuardar); tGuardar = setTimeout(guardar, 400); }

  function alCambiar(e) {
    const t = e.target, el = t.closest('.item');
    if (!el || !S) return;
    const it = MAPA[el.dataset.id];
    if (t.dataset.rub !== undefined) {
      S.rev[it.id] = $$('[data-rub]', el).map((c) => c.checked);
      const c = calificarItem(it);
      $('.fb-cab b', el).textContent = `${fmtPts(c.pts)} / ${ptsTxt(c.max)}`;
      el.classList.remove('bien', 'mal', 'parcial', 'vacio'); el.classList.add(c.estado);
      if (S.entregado) { pintarResumen(); actualizarHistorial(); }
      guardar(); return;
    }
    if (S.entregado || S.comprobados[it.id]) return;
    if (it.tipo === 'auditoria') habilitarAud(el);
    if (it.tipo === 'texto') contar(it, el);
    S.resp[it.id] = leer(it, el);
    if (it.tipo === 'auditoria' && !S.comprobados['D1.prior']) { actualizarOrden(); S.resp['D1.prior'] = leer(MAPA['D1.prior'], itemEl('D1.prior')); }
    el.classList.toggle('respondida', completa(it, S.resp[it.id]));
    if (S.modo === 'practica' && !$('.fb', el).hidden) el.classList.add('cambiada');
    progreso();
    guardarPronto();
  }

  function calificarItem(it) {
    const ctx = { revision: S.rev[it.id] };
    if (it.tipo === 'prior') ctx.audResp = S.resp[it.ref];
    return X.calificar(it, S.resp[it.id], ctx);
  }

  function limpiarMarcas(el) {
    $$('.op-ok, .op-mal, .op-falta', el).forEach((o) => o.classList.remove('op-ok', 'op-mal', 'op-falta'));
    $$('td.ok, td.no, tr.ok, tr.no, tr.parcial', el).forEach((o) => o.classList.remove('ok', 'no', 'parcial'));
    $$('.corr', el).forEach((c) => (c.innerHTML = ''));
  }

  function marcarOps(el, sel, cor, selector = '.op') {
    $$(selector, el).forEach((o) => {
      const i = Number(o.dataset.i), s = sel.includes(i), c = cor.includes(i);
      if (c && s) o.classList.add('op-ok'); else if (c) o.classList.add('op-falta'); else if (s) o.classList.add('op-mal');
    });
  }

  function retro(it, el, c) {
    const fb = $('.fb', el), v = S.resp[it.id];
    el.classList.remove('bien', 'mal', 'parcial', 'vacio', 'cambiada');
    el.classList.add(c.estado);
    limpiarMarcas(el);
    const icon = { bien: '✓', parcial: '◐', mal: '✗', vacio: '○' }[c.estado];
    let h = `<div class="fb-cab"><span class="ico">${icon}</span><b>${fmtPts(c.pts)} / ${ptsTxt(c.max)}</b>${c.estado === 'vacio' ? '<span class="sin-resp">Sin responder</span>' : ''}</div>`;
    if (it.tipo === 'num') h += `<p>Tu respuesta: <b>${esc(v || '—')}</b> ${esc(it.unidad || '')} · ${c.detalle}${it.alternos && it.alternos.length ? ' <small>(por redondeo también se aceptan ' + it.alternos.join(' o ') + ')</small>' : ''}</p>`;
    else if (it.tipo === 'opc') marcarOps(el, v === null || v === undefined ? [] : [v], [it.correcta]);
    else if (it.tipo === 'multi') { marcarOps(el, v || [], it.correctas); h += `<p>${c.detalle}</p>`; }
    else if (it.tipo === 'tabla') {
      it.filas.forEach((f, r) => it.columnas.forEach((col, j) => {
        const td = $(`select[data-r="${r}"][data-c="${j}"]`, el).parentElement, ok = c.marcas[r][j];
        td.classList.add(ok ? 'ok' : 'no');
        if (!ok) $('.corr', td).textContent = '→ ' + f.resp[j].map((k) => col.opciones[k]).join(' o ');
      }));
    } else if (it.tipo === 'texto') {
      const tot = it.rubrica.reduce((a, r) => a + r.pts, 0);
      h += `<p class="sub">Autoevaluación con rúbrica · ${c.palabras} palabras${c.exceso ? ' · <b class="mal-t">excede el límite: el puntaje se reduce a la mitad</b>' : ''}. Las casillas vienen marcadas según las ideas detectadas; ajústalas comparando con la respuesta modelo.</p>
        <ul class="rubrica">${it.rubrica.map((r, k) => `<li><label><input type="checkbox" data-rub="${k}" ${c.marcas[k] ? 'checked' : ''}> ${esc(r.crit)} <span class="peso">${Math.round((r.pts * 100) / tot)} %</span></label></li>`).join('')}</ul>`;
    } else if (it.tipo === 'auditoria') h += retroAuditoria(it, el, c, v);
    else if (it.tipo === 'prior') h += retroPrior(it, el, c, v);
    const solHtml = it.tipo === 'texto' ? `<p><b>Respuesta modelo:</b> ${esc(it.modelo)}</p>` : it.sol || '';
    if (solHtml) h += `<details class="sol"${c.estado !== 'bien' ? ' open' : ''}><summary>Solución</summary>${solHtml}</details>`;
    fb.innerHTML = h;
    fb.hidden = false;
  }

  function retroAuditoria(it, el, c, v) {
    const R = v || { estados: {}, principio: {}, correccion: {}, faltantes: [] };
    const neutros = new Set(it.neutros || []);
    const usados = new Set();
    for (const e of it.errBloque) {
      const cod = e.cods.find((k) => R.estados[k] === 'mal') || e.cods[0];
      usados.add(cod);
      const tr = $(`tr[data-cod="${cod}"]`, el), corr = $('.corr', tr);
      const P = B.PRINCIPIOS[e.principio], C = B.CORRECCIONES[e.correccion];
      if (R.estados[cod] !== 'mal') { tr.classList.add('no'); corr.innerHTML = `✗ <b>Error no detectado:</b> ${esc(e.nombre)}. ${esc(P)} <i>Corrección:</i> ${esc(C)}`; continue; }
      const okP = R.principio[cod] === e.principio, okC = R.correccion[cod] === e.correccion;
      tr.classList.add(okP && okC ? 'ok' : 'parcial');
      corr.innerHTML = `✓ <b>Error detectado</b> (${esc(e.nombre)}).${okP ? '' : ` <b>Principio:</b> ${esc(P)}`}${okC ? '' : ` <b>Corrección:</b> ${esc(C)}`}`;
    }
    $$('tr[data-cod]', el).forEach((tr) => {
      const cod = tr.dataset.cod;
      if (usados.has(cod) || R.estados[cod] !== 'mal') return;
      if (it.errBloque.some((e) => e.cods.includes(cod))) return;
      const corr = $('.corr', tr);
      if (neutros.has(cod)) { corr.innerHTML = 'Se acepta marcarlo: el problema de fondo es que falta la PTAR.'; return; }
      tr.classList.add('no'); corr.innerHTML = '✗ Este bloque es correcto: marcarlo como inconsistente descuenta.';
    });
    marcarOps(el, R.faltantes || [], c.correctasF, '.op');
    return `<p>Errores del tren: ${it.errBloque.length}${it.faltan.length ? ` · componentes faltantes: ${it.faltan.map((f) => esc(f.componente)).join(', ')}` : ' · no falta ningún componente'}.${c.fps && c.fps.length ? ` Falsos positivos: ${c.fps.join(', ')}.` : ''}</p>`;
  }

  function retroPrior(it, el, c, v) {
    const R = v || {};
    marcarOps(el, R.criterio === null || R.criterio === undefined ? [] : [R.criterio], [it.criterioOk], '.op[data-g="criterio"]');
    marcarOps(el, R.recomendacion === null || R.recomendacion === undefined ? [] : [R.recomendacion], [it.recomOk], '.op[data-g="recom"]');
    const okA = it.aceptables.includes(R.aceptable);
    return `<p>Orden: ${c.paresOrden ? `${Math.round(c.fracOrden * 100)} % de los pares de hallazgos verdaderos quedaron en el orden correcto` : 'no se pudo evaluar (marque y ordene al menos dos errores verdaderos de distinta gravedad)'}.</p>
      <p>Elemento aceptable: ${okA ? '✓' : '✗'} ${esc(it.aceptables.join(' o '))}.</p>`;
  }

  // ====================== Entrega y resultados ======================
  function pedirEntrega() {
    const { n, total } = progreso();
    const falt = total - n;
    confirmar(`<b>${S.modo === 'practica' ? '¿Terminar la práctica y calificar?' : '¿Entregar el examen?'}</b><br>Respondiste ${n} de ${total} preguntas${falt ? `; ${falt} quedan incompletas y valen 0` : ''}. Después de entregar no podrás cambiar las respuestas.`, 'Entregar y calificar', () => entregar(false));
  }

  function entregar(restaurando) {
    S.entregado = true;
    if (!S.fin) S.fin = Date.now();
    pararReloj(); pintarReloj();
    $$('#contenido input, #contenido select, #contenido textarea').forEach((i) => { if (i.dataset.rub === undefined) i.disabled = true; });
    $$('[data-accion="comprobar"]').forEach((b) => (b.hidden = true));
    for (const it of Object.values(MAPA)) retro(it, itemEl(it.id), calificarItem(it));
    $('#btn-entregar').hidden = true;
    $('.fin-examen').hidden = true;
    pintarResumen();
    if (!restaurando) { registrarHistorial(); window.scrollTo(0, 0); }
    guardar();
  }

  function resultado() { return X.calificarExamen(EX, S.resp, S.rev); }

  function pintarResumen() {
    const res = resultado(), nota = res.total / 20;
    const usado = Math.max(1, Math.round(((S.fin || Date.now()) - S.inicio) / 60000));
    $('#resumen').innerHTML = `<div class="res-cab"><div class="res-total"><span class="res-pts">${X.fmt(res.total, 1)}</span><span class="res-de">/ 100</span></div>
        <div class="res-nota ${nota >= 3 ? 'apr' : 'rep'}"><b>Nota ${X.fmt(nota, 1)}</b> / 5,0<small>${nota >= 3 ? 'Aprobado' : 'No aprobado'} · ${usado} min · ${NIVELES[S.nivel].titulo}</small></div></div>
      <div class="res-barras">${res.desafios.map((d) => `<a class="res-fila" href="#${d.id}"><span class="res-n">${esc(d.titulo.replace(/^Desafío (\d)\. /, 'D$1 · '))}</span><span class="res-bar"><i style="width:${(100 * d.pts) / d.max}%"></i></span><span class="res-v">${X.fmt(d.pts, 1)} / ${fmtPts(d.max)}</span></a>`).join('')}</div>
      <p class="nota-rub">Debajo de cada pregunta está la corrección y la solución paso a paso. Las respuestas abiertas se califican con una rúbrica: revisa sus casillas y la nota se actualiza sola.</p>
      <div class="res-acc"><button class="btn" data-acc="nuevo">Nuevo examen del mismo nivel</button>${S.nivel < 3 ? `<button class="btn" data-acc="subir">Probar el nivel ×${S.nivel + 1}</button>` : ''}<button class="btn sec" data-acc="repetir">Repetir esta semilla</button><button class="btn sec" data-acc="inicio">Cambiar nivel o modo</button><button class="btn sec" data-acc="imprimir">Imprimir o guardar PDF</button></div>`;
    $('#resumen').hidden = false;
  }

  function registrarHistorial() {
    const h = store.get(K_HIST, []), res = resultado();
    S.histId = 'h' + Date.now();
    h.push({ id: S.histId, fecha: Date.now(), nivel: S.nivel, semilla: S.semilla, modo: S.modo, total: res.total, min: Math.max(1, Math.round((S.fin - S.inicio) / 60000)) });
    store.set(K_HIST, h.slice(-60));
  }
  function actualizarHistorial() {
    const h = store.get(K_HIST, []), r = h.find((x) => x.id === S.histId);
    if (r) { r.total = resultado().total; store.set(K_HIST, h); }
  }

  // ====================== Reloj ======================
  function arrancarReloj() { pararReloj(); pintarReloj(); reloj = setInterval(pintarReloj, 1000); }
  function pararReloj() { if (reloj) clearInterval(reloj); reloj = null; }
  function pintarReloj() {
    if (!S) return;
    const el = $('#reloj'), trans = ((S.fin || Date.now()) - S.inicio) / 1000;
    if (S.minutos > 0) {
      const rest = S.minutos * 60 - trans;
      if (rest <= 0 && !S.entregado) { el.textContent = '00:00'; entregar(false); avisar('Se acabó el tiempo: el examen se entregó y calificó automáticamente.'); return; }
      el.textContent = mmss(Math.max(0, rest));
      el.title = 'Tiempo restante';
      el.classList.toggle('poco', rest < 600 && !S.entregado);
    } else { el.textContent = mmss(trans); el.title = 'Tiempo transcurrido'; }
  }

  // ====================== Utilidades de interfaz ======================
  function confirmar(html, okTxt, cb) {
    $('#modal-texto').innerHTML = html;
    $('#modal-ok').textContent = okTxt;
    $('#modal').hidden = false;
    $('#modal-ok').onclick = () => { $('#modal').hidden = true; cb(); };
    $('#modal-cancel').onclick = () => { $('#modal').hidden = true; };
  }
  function avisar(txt) {
    const t = $('#toast'); t.textContent = txt; t.hidden = false;
    clearTimeout(avisar.t); avisar.t = setTimeout(() => (t.hidden = true), 6000);
  }

  function pintarFormulario() {
    $('#formulario-lista').innerHTML = B.FORMULARIO.map((l) => `<li>${l.split(' · ').map(esc).join('<br>')}</li>`).join('');
  }

  // ====================== Autoprueba (verificación automática) ======================
  function autoprueba(q) {
    const nivel = Number(q.get('nivel') || 1), semilla = Number(q.get('semilla') || 1);
    store.del(K_PROG);
    iniciar(nuevoEstado(nivel, semilla, q.get('modo') || 'examen', 0));
    if (q.get('autotest') === '1') {
      const R = X.respuestasCorrectas(EX);
      const ids = ['D1.aud'].concat(Object.keys(R).filter((k) => k !== 'D1.aud'));
      for (const id of ids) { S.resp[id] = R[id]; escribir(MAPA[id], itemEl(id), R[id]); if (id === 'D1.aud') actualizarOrden(); }
      actualizarOrden();
      // Releer desde la página: comprueba que lo que ve el estudiante es lo que se califica.
      Object.values(MAPA).forEach((it) => { S.resp[it.id] = leer(it, itemEl(it.id)); itemEl(it.id).classList.toggle('respondida', completa(it, S.resp[it.id])); });
      progreso();
    }
    if (q.get('autotest') === '2') {
      // Respuestas erróneas de muestra, para revisar cómo se ve la corrección.
      const R = {};
      for (const it of Object.values(MAPA)) {
        if (it.tipo === 'num') R[it.id] = '1';
        else if (it.tipo === 'opc') R[it.id] = (it.correcta + 1) % it.opciones.length;
        else if (it.tipo === 'multi') R[it.id] = [0, 1];
        else if (it.tipo === 'tabla') R[it.id] = it.filas.map(() => it.columnas.map(() => 0));
        else if (it.tipo === 'texto') R[it.id] = 'Se recomienda aprobar la solicitud porque el río tiene agua suficiente en el año.';
        else if (it.tipo === 'auditoria') { const e = {}, p = {}, c = {}; it.bloques.slice(0, 4).forEach((b) => { e[b.cod] = 'mal'; p[b.cod] = it.principios[0].k; c[b.cod] = it.correcciones[0].k; }); it.bloques.slice(4).forEach((b) => (e[b.cod] = 'ok')); R[it.id] = { estados: e, principio: p, correccion: c, faltantes: [4] }; }
        else if (it.tipo === 'prior') R[it.id] = { criterio: 1, recomendacion: 0, aceptable: it.bloques[0].cod, orden: {} };
      }
      for (const id of ['D1.aud'].concat(Object.keys(R).filter((k) => k !== 'D1.aud'))) { S.resp[id] = R[id]; escribir(MAPA[id], itemEl(id), R[id]); if (id === 'D1.aud') actualizarOrden(); }
      Object.values(MAPA).forEach((it) => { S.resp[it.id] = leer(it, itemEl(it.id)); });
    }
    if (q.get('comprobar') === '1') $$('[data-accion="comprobar"]').forEach((b) => b.click());
    if (q.get('entregar') !== '0') entregar(true);
    const res = resultado();
    document.title = `AUTOTEST ${res.total}/${res.max}`;
    document.body.dataset.autotest = String(res.total);
    store.del(K_PROG);
  }

  // ====================== Eventos ======================
  function eventos() {
    $('#contenido').addEventListener('input', alCambiar);
    $('#contenido').addEventListener('change', alCambiar);
    $('#contenido').addEventListener('click', (e) => {
      const b = e.target.closest('[data-accion="comprobar"]'); if (!b) return;
      const el = b.closest('.item'), it = MAPA[el.dataset.id];
      S.resp[it.id] = leer(it, el);
      retro(it, el, calificarItem(it));
      S.comprobados[it.id] = true; bloquearItem(el); progreso(); guardar();
    });
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-acc]'); if (!b) return;
      const a = b.dataset.acc;
      if (a === 'comenzar') comenzar(leerInicio());
      else if (a === 'azar') $('#semilla').value = semillaAzar();
      else if (a === 'continuar') iniciar(store.get(K_PROG));
      else if (a === 'descartar') { store.del(K_PROG); pintarInicio(); }
      else if (a === 'repetir-hist') comenzar({ nivel: Number(b.dataset.n), semilla: Number(b.dataset.s), modo: leerInicio().modo, minutos: leerInicio().minutos });
      else if (a === 'nuevo') comenzar({ nivel: S.nivel, semilla: semillaAzar(), modo: S.modo, minutos: S.minutos, sinPreguntar: true });
      else if (a === 'subir') comenzar({ nivel: S.nivel + 1, semilla: semillaAzar(), modo: S.modo, minutos: S.minutos, sinPreguntar: true });
      else if (a === 'repetir') comenzar({ nivel: S.nivel, semilla: S.semilla, modo: S.modo, minutos: S.minutos, sinPreguntar: true });
      else if (a === 'inicio') { if (S && S.entregado) store.del(K_PROG); mostrar('inicio'); }
      else if (a === 'salir') { guardar(); mostrar('inicio'); }
      else if (a === 'imprimir') window.print();
      else if (a === 'formulario') $('#formulario').hidden = !$('#formulario').hidden;
      else if (a === 'cerrar-form') $('#formulario').hidden = true;
      else if (a === 'entregar') pedirEntrega();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('#modal').hidden = true; $('#formulario').hidden = true; } });
  }

  // ====================== Arranque ======================
  function arrancar() {
    pintarFormulario();
    eventos();
    const q = new URLSearchParams(location.search);
    if (q.get('autotest') !== null) { autoprueba(q); return; }
    pintarInicio();
    if (q.get('nivel')) { const r = $(`input[name="nivel"][value="${Number(q.get('nivel'))}"]`); if (r) r.checked = true; }
    if (q.get('semilla')) $('#semilla').value = Number(q.get('semilla')) || semillaAzar();
    if (q.get('modo') === 'practica') $('input[name="modo"][value="practica"]').checked = true;
    if (q.get('ver') === '1') { store.del(K_PROG); comenzar(Object.assign(leerInicio(), { sinPreguntar: true })); return; }
    mostrar('inicio');
  }
  arrancar();
})();
