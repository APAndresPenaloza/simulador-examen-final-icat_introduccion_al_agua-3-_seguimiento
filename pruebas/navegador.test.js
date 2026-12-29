// node --test pruebas/navegador.test.js   ·   Lo que solo se ve en un navegador. Usa Playwright si está instalado; si no, estas pruebas se saltan.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), http = require('node:http'), path = require('node:path'), { execSync } = require('node:child_process');
const RAIZ = path.join(__dirname, '..'), TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const chromium = (() => { for (const f of [() => require('playwright'), () => require(path.join(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(), 'playwright'))]) try { return f().chromium; } catch (e) { /* no está */ } return null; })();
const op = { skip: chromium ? false : 'no está Playwright', timeout: 240000 };
let nav, srv, base;
test.before(async () => {
  if (!chromium) return;
  srv = http.createServer((q, s) => { const f = path.join(RAIZ, decodeURIComponent(q.url.replace(/[?#].*$/, '')).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TIPO[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${srv.address().port}/`;
  nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
});
test.after(async () => { if (nav) await nav.close(); if (srv) srv.close(); });
/** Abre una dirección del sitio en un navegador limpio. Anota en p.errores todo lo que falle. */
const abrir = async (ruta = '', { ancho = 1280, alto = 850, antes } = {}) => {
  const c = await nav.newContext({ viewport: { width: ancho, height: alto } }), p = await c.newPage(); p.errores = [];
  p.on('pageerror', (e) => p.errores.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') p.errores.push(m.text()); }); p.on('response', (r) => { if (r.status() >= 400) p.errores.push(`${r.status()} ${r.url()}`); });
  if (antes) await antes(p); await p.goto(base + ruta); return p;
};
const cerrar = (p) => p.context().close();

const guardado = (p, k) => p.evaluate((x) => JSON.parse(localStorage.getItem(x)), k);

test('FR-004: con las respuestas correctas la página da 100 en los tres niveles', op, async () => { for (const n of [1, 2, 3]) for (const s of [5, 12]) { const p = await abrir(`?autotest=1&nivel=${n}&semilla=${s}`); assert.equal(await p.title(), 'AUTOTEST 100/100', `nivel ${n}, semilla ${s}`); assert.deepEqual(p.errores, []); await cerrar(p); } });
test('FR-008: en modo examen se entrega solo al acabarse el tiempo', op, async () => {
  const p = await abrir('', { antes: (q) => q.clock.install({ time: new Date('2027-02-01T08:00:00-05:00') }) }); await p.selectOption('#tiempo', '90'); await p.click('[data-acc=comenzar]'); await p.clock.fastForward('01:29:00'); assert.ok(await p.locator('#resumen').isHidden()); await p.clock.fastForward('01:01'); await p.waitForSelector('#resumen:not([hidden])'); assert.match(await p.textContent('#toast'), /Se acabó el tiempo/); assert.deepEqual(p.errores, []); await cerrar(p);
});
test('FR-009: en práctica, comprobar corrige y deja fija la respuesta', op, async () => {
  const p = await abrir('?nivel=1&modo=practica&semilla=7'); await p.check('input[name=modo][value=practica]'); await p.click('[data-acc=comenzar]'); const it = p.locator('.item', { has: p.locator('input[type=text], input[inputmode]') }).first(); await it.locator('input').first().fill('1'); await it.locator('[data-accion=comprobar], [data-acc=comprobar]').first().click();
  assert.ok(await it.locator('input').first().isDisabled()); assert.match(await it.innerText(), /esperada|Correcta|Solución/i); await cerrar(p);
});
test('FR-010: si se cierra la página, el examen se puede continuar', op, async () => {
  const p = await abrir(); await p.fill('#semilla', '11'); await p.click('[data-acc=comenzar]'); const c = p.locator('.item input[type=text], .item input[inputmode]').first(); await c.fill('123'); await p.waitForTimeout(700); const antes = await guardado(p, 'icat-sim-progreso-v1'); assert.ok(Object.values(antes.resp).includes('123'));
  await p.goto(base); await p.click('#en-curso [data-acc=continuar]'); assert.deepEqual((await guardado(p, 'icat-sim-progreso-v1')).resp, antes.resp); assert.equal(await p.locator('.item input[type=text], .item input[inputmode]').first().inputValue(), '123'); await cerrar(p);
});
test('FR-013: en un celular nada se sale de la pantalla', op, async () => { for (const u of ['', '?ver=1&nivel=3&semilla=4', '?autotest=1&nivel=3&semilla=2', '?autotest=2&nivel=2&semilla=9']) { const p = await abrir(u, { ancho: 390 }); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 391, `${u}: ${await p.evaluate(() => document.documentElement.scrollWidth)}`); assert.deepEqual(p.errores, []); await cerrar(p); } });
