// Pruebas del motor: node pruebas/prueba.js [semillas por nivel]
require('../js/banco.js');
require('../js/examen.js');
const X = globalThis.ICAT.examen;
const N = Number(process.argv[2] || 300);
const NOM = { D1: 15, D2: 20, D3: 15, D4: 10, D5: 20, D6: 20 };
let fallos = 0;
const fallo = (...a) => { fallos++; if (fallos < 40) console.log('FALLO', ...a); };

function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function respuestaAleatoria(it, r) {
  const pick = (n) => Math.floor(r() * n);
  if (it.tipo === 'num') return String((it.resp * (0.5 + r())).toFixed(3)).replace('.', ',');
  if (it.tipo === 'opc') return pick(it.opciones.length);
  if (it.tipo === 'multi') return it.opciones.map((o, i) => i).filter(() => r() < 0.3);
  if (it.tipo === 'tabla') return it.filas.map(() => it.columnas.map((c) => pick(c.opciones.length)));
  if (it.tipo === 'texto') return 'El agua es importante para la ciudad.';
  if (it.tipo === 'auditoria') {
    const estados = {}, principio = {}, correccion = {};
    it.bloques.forEach((b) => { estados[b.cod] = r() < 0.4 ? 'mal' : 'ok'; principio[b.cod] = it.principios[pick(it.principios.length)].k; correccion[b.cod] = it.correcciones[pick(it.correcciones.length)].k; });
    return { estados, principio, correccion, faltantes: [pick(it.faltantesOpciones.length)] };
  }
  if (it.tipo === 'prior') return { criterio: pick(3), recomendacion: pick(3), aceptable: it.bloques[pick(it.bloques.length)].cod, orden: {} };
}

const stats = {};
for (const nivel of [1, 2, 3]) {
  const tot = { ok: 0, aleat: [], vacio: [], palabras: { D2: 0, D3: 0, D4: 0 }, escen: {}, errores: {} };
  for (let s = 1; s <= N; s++) {
    let ex;
    try { ex = X.generar(nivel, s); } catch (e) { fallo('generar', nivel, s, e.message); continue; }
    // Puntos por desafío.
    for (const ds of ex.desafios) if (Math.abs(ds.puntos - NOM[ds.id]) > 1e-9) fallo('puntos', nivel, s, ds.id, ds.puntos);
    // Identificadores únicos.
    const ids = ex.desafios.flatMap((d) => d.items.map((i) => i.id));
    if (new Set(ids).size !== ids.length) fallo('ids repetidos', nivel, s);
    // Valores numéricos válidos.
    for (const ds of ex.desafios) for (const it of ds.items) {
      if (it.tipo === 'num' && !isFinite(it.resp)) fallo('resp no finita', nivel, s, it.id);
      if (it.tipo === 'opc' && !(it.correcta >= 0 && it.correcta < it.opciones.length)) fallo('opc', nivel, s, it.id);
      if (it.tipo === 'multi' && !it.correctas.length) fallo('multi sin correctas', nivel, s, it.id);
      if (it.tipo === 'tabla') it.filas.forEach((f) => f.resp.forEach((a, j) => { if (!a.length || a.some((v) => v < 0 || v >= it.columnas[j].opciones.length)) fallo('tabla', nivel, s, it.id, f.etiqueta); }));
      if (it.tipo === 'texto') {
        const n = X.palabras(it.modelo);
        if (n > it.limite) fallo('modelo largo', nivel, s, it.id, n, '>', it.limite);
        tot.palabras[ds.id] = Math.max(tot.palabras[ds.id], n);
        const m = X.marcarRubrica(it, it.modelo);
        if (!m.every(Boolean)) fallo('rúbrica del modelo incompleta', nivel, s, it.id, JSON.stringify(m));
      }
      if (it.tipo === 'auditoria') {
        it.errBloque.forEach((e) => { if (!e.cods.length) fallo('error sin bloque', nivel, s, e.k); tot.errores[e.k] = (tot.errores[e.k] || 0) + 1; });
        it.faltan.forEach((f) => (tot.errores[f.k] = (tot.errores[f.k] || 0) + 1));
        const cods = it.bloques.map((b) => b.cod); if (new Set(cods).size !== cods.length) fallo('códigos repetidos', nivel, s);
      }
    }
    // Respuestas correctas → 100.
    const R = X.respuestasCorrectas(ex);
    const c = X.calificarExamen(ex, R);
    if (Math.abs(c.total - 100) > 1e-6 || Math.abs(c.max - 100) > 1e-6) {
      const malos = Object.entries(c.items).filter(([k, v]) => v.pts < v.max - 1e-9).map(([k, v]) => `${k}:${v.pts}/${v.max}`);
      fallo('correctas≠100', nivel, s, c.total, malos.join(' '));
    } else tot.ok++;
    // Vacío → 0.
    const v = X.calificarExamen(ex, {});
    tot.vacio.push(v.total);
    if (v.total > 1e-9) fallo('vacío>0', nivel, s, v.total, Object.entries(v.items).filter(([k, x]) => x.pts > 0).map(([k, x]) => k + ':' + x.pts).join(' '));
    // Aleatorio.
    const r = azar(s * 31 + nivel);
    const RA = {};
    ex.desafios.forEach((d) => d.items.forEach((it) => (RA[it.id] = respuestaAleatoria(it, r))));
    tot.aleat.push(X.calificarExamen(ex, RA).total);
    const esc = ex.datos.a5.escenario; tot.escen[esc] = (tot.escen[esc] || 0) + 1;
  }
  const prom = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  stats[nivel] = { correctas100: `${tot.ok}/${N}`, aleatorioProm: prom(tot.aleat), aleatorioMax: Math.max(...tot.aleat).toFixed(1), palabrasMax: tot.palabras, escenariosD5: tot.escen, erroresD1: tot.errores };
}
console.log(JSON.stringify(stats, null, 1));

// Casos puntuales del calificador.
const it = { tipo: 'num', resp: 1234.5, puntos: 1, tol: 0.02 };
const casos = [['1234,5', 1], ['1.234,5', 1], ['1234.5', 1], ['1,234.5', 1], ['1 234,5', 1], ['1.235', 1], ['12345', 0], ['', 0]];
for (const [t, esp] of casos) { const r = X.calificar(it, t); if (r.pts !== esp) fallo('parseo', t, r.pts); }
const it2 = { tipo: 'num', resp: 0.165, puntos: 1, tol: 0.02 };
for (const [t, esp] of [['0,165', 1], ['0.165', 1], [',165', 1], ['0,17', 0], ['165', 0]]) { const r = X.calificar(it2, t); if (r.pts !== esp) fallo('parseo2', t, r.pts); }
const it3 = { tipo: 'num', resp: 4, puntos: 1, tol: 0, abs: 0, alternos: [3, 5] };
for (const [t, esp] of [['4', 1], ['3', 1], ['5', 1], ['6', 0]]) { const r = X.calificar(it3, t); if (r.pts !== esp) fallo('alternos', t, r.pts); }
console.log(fallos ? `${fallos} fallos` : 'Todas las pruebas pasaron');
process.exit(fallos ? 1 : 0);
