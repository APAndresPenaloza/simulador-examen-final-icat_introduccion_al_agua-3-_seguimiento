// node --test pruebas/especificacion.test.js   ·   Que el simulador cumpla su especificación (specs/) y que los documentos digan lo mismo que el código.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const RAIZ = path.join(__dirname, '..'), leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8'), hay = (f) => fs.existsSync(path.join(RAIZ, f));
const SPECS = fs.readdirSync(path.join(RAIZ, 'specs')).sort(), DOCS = SPECS.flatMap((d) => ['spec', 'plan', 'tasks'].map((x) => `specs/${d}/${x}.md`));
const PRUEBAS = fs.readdirSync(__dirname).filter((f) => f.includes('.test.')).map((f) => path.relative(RAIZ, path.join(__dirname, f)));

test('cada requisito tiene una prueba que lo nombra', () => {
  const ids = SPECS.flatMap((d) => [...leer(`specs/${d}/spec.md`).matchAll(/^- \*\*(FR-\d{3})\*\*/gm)].map((m) => m[1]));
  const citados = new Set(PRUEBAS.flatMap((f) => [...leer(f).matchAll(/\btest\(\s*(['"`])(.*?)\1/g)]).flatMap((m) => m[2].match(/FR-\d{3}/g) || []));
  assert.ok(ids.length, 'no hay requisitos'); assert.equal(new Set(ids).size, ids.length, 'hay números repetidos');
  assert.deepEqual(ids.filter((id) => !citados.has(id)), [], 'requisitos sin prueba'); assert.deepEqual([...citados].filter((id) => !ids.includes(id)), [], 'pruebas de requisitos que no existen');
});
test('la constitución, las especificaciones, los planes y las tareas están completos', () => {
  for (const f of ['.specify/memory/constitution.md', ...DOCS]) assert.doesNotMatch(leer(f), /\[[A-Z][A-Z0-9_ #]{3,}\]|NEEDS CLARIFICATION|ACTION REQUIRED/, f);
});
test('los archivos que nombran los documentos existen', () => {
  for (const f of ['CLAUDE.md', '.specify/memory/constitution.md', ...DOCS]) for (const [, x] of leer(f).matchAll(/`((?:\.?[A-Za-z_][\w-]*\/)+[\w.-]*|[\w-]+\.(?:js|mjs|html|json|md|css|py))`/g)) assert.ok(hay(x), `${f} nombra ${x}, que no existe`);
});
const { execFileSync } = require('node:child_process');
const index = leer('index.html'), archivos = (d, ext) => fs.readdirSync(path.join(RAIZ, d), { recursive: true }).map((f) => path.posix.join(d, String(f).replace(/\\/g, '/'))).filter((f) => f.endsWith(ext)).sort();
require('../js/banco.js'); require('../js/examen.js'); const X = globalThis.ICAT.examen, NIVELES = [1, 2, 3], items = (ex) => ex.desafios.flatMap((d) => d.items);

test('FR-001: seis desafíos con los puntos de la versión VB', () => { for (const n of NIVELES) for (let s = 1; s <= 40; s++) assert.deepEqual(X.generar(n, s).desafios.map((d) => [d.id, Math.round(d.puntos * 1e6) / 1e6]), [['D1', 15], ['D2', 20], ['D3', 15], ['D4', 10], ['D5', 20], ['D6', 20]]); });
test('FR-002: la misma semilla repite el examen y otra lo cambia', () => { for (const n of NIVELES) { const q = (s) => JSON.stringify(X.generar(n, s)); assert.equal(q(2026), q(2026)); assert.notEqual(q(2026), q(2027)); } });
test('FR-003: cada nivel tiene más errores en el tren y más por resolver', () => {
  const errores = (n) => { const c = new Set(); for (let s = 1; s <= 200; s++) { const a = items(X.generar(n, s)).find((i) => i.tipo === 'auditoria'); c.add(a.errBloque.length + a.faltan.length); } return [...c].sort(); }; assert.deepEqual(NIVELES.map(errores), [[4], [5], [6, 7]]);
  const cuantos = NIVELES.map((n) => items(X.generar(n, 7)).length); assert.ok(cuantos[0] < cuantos[1] && cuantos[1] < cuantos[2], String(cuantos));
});
test('FR-004: las respuestas correctas suman 100, en blanco da 0 y los modelos cumplen su rúbrica', () => { assert.match(execFileSync(process.execPath, ['pruebas/prueba.js', '300'], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 1e8 }), /Todas las pruebas pasaron/); });
test('FR-005: se entienden coma, punto y miles, con 2 % de margen', () => { for (const [r, t, bien] of [[12500, '12.500', 1], [12500, '12500', 1], [0.165, '0,165', 1], [0.165, '0.165', 1], [0.165, '0,17', 0], [1234.5, '1250', 1], [1234.5, '1270', 0], [1234.5, '', 0]]) assert.equal(X.calificar({ tipo: 'num', resp: r, puntos: 1, tol: 0.02 }, t).pts, bien, `${t} frente a ${r}`); });
test('FR-006: marcar de más descuenta en la selección múltiple y en la auditoría del tren', () => {
  const m = { tipo: 'multi', opciones: ['a', 'b', 'c', 'd'], correctas: [0, 1], puntos: 4 }; assert.deepEqual([[0, 1], [0], [0, 2], [0, 1, 2, 3]].map((r) => X.calificar(m, r).pts), [4, 2, 0, 0]);
  for (let s = 1; s <= 60; s++) { const ex = X.generar(2, s), a = items(ex).find((i) => i.tipo === 'auditoria'), R = X.respuestasCorrectas(ex)[a.id], buenos = a.bloques.map((b) => b.cod).filter((c) => !a.errBloque.some((e) => e.cods.includes(c)) && !(a.neutros || []).includes(c)); if (!buenos.length) continue; const mal = { ...R, estados: { ...R.estados, [buenos[0]]: 'mal' } }; assert.ok(X.calificar(a, mal).pts < X.calificar(a, R).pts, `semilla ${s}`); }
});
test('FR-007: pasarse del límite de palabras reduce la respuesta abierta a la mitad', () => { const t = { tipo: 'texto', limite: 5, rubrica: [{ crit: 'agua', pts: 1, claves: [['agua']] }], modelo: 'agua', puntos: 2 }; assert.equal(X.calificar(t, 'el agua es vida').pts, 2); assert.equal(X.calificar(t, 'el agua es vida para todos nosotros').pts, 1); assert.equal(X.calificar(t, '').pts, 0); });
test('FR-011: abre desde una copia descargada y no pide nada a otros sitios', () => {
  const l = [...index.matchAll(/<(?:script|link|img|iframe)\b[^>]*?\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !u.startsWith('data:')); assert.ok(l.length > 3);
  for (const u of l) { assert.doesNotMatch(u, /^(?:[a-z]+:)?\/\//i, u); assert.ok(hay(u.replace(/\?.*/, '')), `falta ${u}`); }
  for (const f of archivos('css', '.css')) for (const [, u] of leer(f).matchAll(/url\(\s*['"]?([^'")]+)/g)) if (!/^(data:|#)/.test(u)) { assert.doesNotMatch(u, /^[a-z]+:/i, u); assert.ok(hay(path.posix.join(path.posix.dirname(f), u)), `${f}: falta ${u}`); }
});
test('FR-012: las respuestas y el historial no salen del navegador', () => { for (const f of archivos('js', '.js')) assert.doesNotMatch(leer(f), /\bfetch\s*\(|XMLHttpRequest|sendBeacon|new WebSocket|EventSource|document\.cookie/, f); });
