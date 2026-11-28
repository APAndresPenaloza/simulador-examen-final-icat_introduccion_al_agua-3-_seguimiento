/* Generador y calificador de simulacros del Examen Final Integrador (ICAT · USM).
   Nivel 1 = base (como la versión VB), nivel 2 = doble, nivel 3 = triple de difícil.
   Cada semilla produce un examen distinto y reproducible. Lógica pura: sin acceso al DOM. */
(function (G) {
  'use strict';
  const ICAT = (G.ICAT = G.ICAT || {});
  const B = ICAT.banco;

  // ====================== utilidades ======================
  function crearAzar(semilla) {
    let a = semilla >>> 0;
    const r = () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const z = {
      r,
      u: (x, y) => x + (y - x) * r(),
      ent: (x, y) => Math.floor(x + (y - x + 1) * r()),
      paso: (x, y, p) => { const n = Math.round((y - x) / p); return +(x + p * Math.floor(r() * (n + 1))).toFixed(6); },
      elegir: (arr) => arr[Math.floor(r() * arr.length)],
      barajar: (arr) => { const c = arr.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; },
    };
    z.muestra = (arr, k) => z.barajar(arr).slice(0, k);
    return z;
  }

  function fmt(x, d = 2) {
    if (x === null || x === undefined || !isFinite(x)) return '—';
    const s = Math.abs(x).toFixed(d);
    let [e, f] = s.split('.');
    e = e.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const neg = x < 0 && Number(s) !== 0;
    return (neg ? '−' : '') + e + (f ? ',' + f : '');
  }
  const r2 = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
  // Formato de la respuesta esperada: cifras útiles, sin ceros sobrantes.
  function fmtResp(x, unidad) {
    if (Math.abs(x - Math.round(x)) < 1e-9 && Math.abs(x) >= 1) return fmt(Math.round(x), 0);
    if (unidad === '%') return fmt(x, 1);
    const a = Math.abs(x), d = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : a >= 1 ? 3 : 4;
    return fmt(x, d).replace(/(,\d*?)0+$/, '$1').replace(/,$/, '');
  }

  // Interpretaciones posibles de lo que escribe el estudiante (coma o punto decimal, punto de miles).
  function candidatos(txt) {
    if (txt === null || txt === undefined) return [];
    const s = String(txt).trim().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/%$/, '');
    if (!s) return [];
    const out = new Set();
    const add = (t) => { if (/^-?\d*\.?\d+$/.test(t) || /^-?\d+\.?$/.test(t)) { const n = Number(t); if (isFinite(n)) out.add(n); } };
    const miles = /^-?[1-9]\d{0,2}([.,]\d{3})+$/;
    if (s.includes(',') && s.includes('.')) {
      add(s.replace(/\./g, '').replace(',', '.'));
      add(s.replace(/,/g, ''));
    } else if (s.includes(',')) {
      if ((s.match(/,/g) || []).length === 1) add(s.replace(',', '.'));
      if (miles.test(s)) add(s.replace(/,/g, ''));
    } else if (s.includes('.')) {
      if ((s.match(/\./g) || []).length === 1) add(s);
      if (miles.test(s)) add(s.replace(/\./g, ''));
    } else add(s);
    return [...out];
  }

  const normal = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const palabras = (t) => (String(t || '').trim().match(/\S+/g) || []).length;

  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const MES3 = MESES.map((m) => m.slice(0, 3));
  const DIAS_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const PATRON = [1.10, 0.85, 0.66, 1.00, 1.90, 2.40, 2.00, 2.80, 4.40, 5.30, 3.60, 1.80];
  const CDC_VB = [[50, 1.85], [70, 1.15], [85, 0.74], [90, 0.58], [95, 0.46], [99, 0.36]];

  function cdcBase(p) {
    const t = CDC_VB; let i;
    if (p <= t[0][0]) i = 0; else if (p >= t[t.length - 1][0]) i = t.length - 2; else { i = 0; while (!(p >= t[i][0] && p <= t[i + 1][0])) i++; }
    const [p1, q1] = t[i], [p2, q2] = t[i + 1];
    return Math.exp(Math.log(q1) + (p - p1) * (Math.log(q2) - Math.log(q1)) / (p2 - p1));
  }
  function pctDeQ(tabla, q) {
    for (let i = 0; i < tabla.length - 1; i++) {
      const [p1, q1] = tabla[i], [p2, q2] = tabla[i + 1];
      if (q <= q1 + 1e-12 && q >= q2 - 1e-12) return { p: p1 + (q - q1) * (p2 - p1) / (q2 - q1), i };
    }
    return null;
  }
  function qDePct(tabla, p) {
    for (let i = 0; i < tabla.length - 1; i++) {
      const [p1, q1] = tabla[i], [p2, q2] = tabla[i + 1];
      if (p >= p1 - 1e-12 && p <= p2 + 1e-12) return { q: q1 + (p - p1) * (q2 - q1) / (p2 - p1), i };
    }
    return null;
  }
  // Describe un conjunto circular de meses como rangos: "de abril a enero".
  function rangos(bools) {
    const idx = []; for (let i = 0; i < 12; i++) if (bools[i]) idx.push(i);
    if (!idx.length) return 'ningún mes';
    if (idx.length === 12) return 'todo el año';
    let ini = idx.find((i) => !bools[(i + 11) % 12]);
    const grupos = []; let i = ini, vistos = 0;
    while (vistos < 12) {
      if (bools[i] && !bools[(i + 11) % 12]) {
        let j = i; while (bools[(j + 1) % 12] && (j + 1) % 12 !== i) j = (j + 1) % 12;
        grupos.push([i, j]);
      }
      i = (i + 1) % 12; vistos++;
    }
    const txt = grupos.map(([a, b]) => (a === b ? MESES[a].toLowerCase() : `de ${MESES[a].toLowerCase()} a ${MESES[b].toLowerCase()}`));
    return txt.length === 1 ? txt[0] : txt.slice(0, -1).join(', ') + ' y ' + txt[txt.length - 1];
  }
  // Opciones barajadas con la correcta en posición aleatoria.
  const mezclar = (z, correcta, otras) => { const ops = z.barajar([correcta].concat(otras)); return { opciones: ops, correcta: ops.indexOf(correcta) }; };
  // Enteros que también se aceptan cuando el cociente queda muy cerca de un entero (redondeos intermedios).
  function alternosEntero(x, N) {
    const f = x - Math.floor(x);
    return f < 0.03 || f > 0.97 ? [N - 1, N + 1].filter((a) => a >= 0) : [];
  }
  const tablaHTML = (cab, filas, cls = '') => `<table class="dato ${cls}"><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  // ====================== Desafío 1: auditoría ======================
  function genD1(z, nivel) {
    const E = B.ERRORES;
    const cfg = {
      1: { pool: ['dsc_arriba', 'dsf_antes', 'sed_antes_cof', 'lodos_arriba', 'des_despues', 'sin_tanque'], n: 4, acep: ['adu', 'des'], nAcep: 1 },
      2: { pool: ['dsc_arriba', 'dsf_antes', 'sed_antes_cof', 'fil_antes_sed', 'lodos_arriba', 'des_despues', 'sin_tanque', 'red_qmd', 'cap_qmd', 'bypass'], n: 5, acep: ['adu', 'des', 'cap', 'tac'], nAcep: 2 },
      3: { pool: Object.keys(E), n: z.ent(6, 7), acep: ['adu', 'des', 'cap', 'tac', 'rec'], nAcep: 3 },
    }[nivel];
    const exclusivos = [['sed_antes_cof', 'fil_antes_sed'], ['dsf_antes', 'contacto', 'sin_dsf']];
    let errores = [];
    for (const k of z.barajar(cfg.pool)) {
      if (errores.length >= cfg.n) break;
      if (exclusivos.some((g) => g.includes(k) && g.some((o) => o !== k && errores.includes(o)))) continue;
      errores.push(k);
    }
    if (!errores.some((k) => E[k].salud)) errores[errores.length - 1] = 'dsc_arriba';
    errores = [...new Set(errores)];
    // Elementos aceptables compatibles.
    let acep = z.barajar(cfg.acep).filter((a) => !(a === 'cap' && errores.includes('cap_qmd')) && !(a === 'des' && errores.includes('des_despues')));
    if (nivel === 1 && !acep.includes('adu') && !acep.includes('des')) acep.unshift('adu');
    acep = acep.slice(0, cfg.nAcep);

    // Tren base y satélites.
    let cadena = ['cap', 'des', 'adu', 'cof', 'sed', 'fil', 'dsf', 'tan', 'red', 'usu', 'alc', 'ptar', 'dsc'];
    const texto = Object.assign({}, B.BLOQUES);
    const satelites = [{ k: 'lod', padre: 'sed' }];
    const mover = (k, despuesDe) => { cadena = cadena.filter((c) => c !== k); const i = cadena.indexOf(despuesDe); cadena.splice(i + 1, 0, k); };
    const intercambiar = (a, b) => { const i = cadena.indexOf(a), j = cadena.indexOf(b); [cadena[i], cadena[j]] = [cadena[j], cadena[i]]; };
    if (acep.includes('tac')) { mover('tac', 'adu'); texto.tac = B.ACEPTABLES.tac.texto; }
    for (const k of errores) {
      const e = E[k];
      if (k === 'dsf_antes') mover('dsf', acep.includes('tac') ? 'tac' : 'adu');
      if (k === 'contacto') { cadena = cadena.filter((c) => c !== 'dsf'); cadena.splice(cadena.indexOf('red'), 0, 'dsf'); }
      if (k === 'sin_dsf') cadena = cadena.filter((c) => c !== 'dsf');
      if (k === 'sed_antes_cof') intercambiar('sed', 'cof');
      if (k === 'fil_antes_sed') intercambiar('fil', 'sed');
      if (k === 'des_despues') mover('des', 'fil');
      if (k === 'sin_tanque') cadena = cadena.filter((c) => c !== 'tan');
      if (k === 'sin_ptar') cadena = cadena.filter((c) => c !== 'ptar');
      if (k === 'bypass') satelites.push({ k: 'byp', padre: 'adu' });
      if (e.texto) texto[e.bloque] = e.texto;
    }
    if (errores.includes('sin_ptar')) texto.dsc = errores.includes('dsc_arriba') ? 'Descarga del alcantarillado a la quebrada, aguas arriba de la captación' : 'Descarga del alcantarillado a la quebrada, aguas abajo de la captación';
    if (acep.includes('adu')) texto.adu = B.ACEPTABLES.adu.texto;
    if (acep.includes('des')) texto.des = B.ACEPTABLES.des.texto;
    if (acep.includes('cap')) texto.cap = B.ACEPTABLES.cap.texto;
    if (acep.includes('rec')) { satelites.push({ k: 'rec', padre: 'fil' }); texto.rec = B.ACEPTABLES.rec.texto; }
    if (!errores.includes('lodos_arriba')) texto.lod = 'Lodos de la sedimentación a lechos de secado';
    else texto.lod = 'Lodos de la sedimentación vertidos a la quebrada, aguas arriba de la captación';
    if (errores.includes('bypass')) texto.byp = E.bypass.texto;

    const bloques = cadena.map((k, i) => ({ k, cod: 'E' + (i + 1), texto: texto[k], satelite: false }));
    for (const s of satelites) {
      const p = bloques.find((b) => b.k === s.padre);
      bloques.push({ k: s.k, cod: p.cod + 'a', texto: texto[s.k], satelite: true, padre: p.cod });
    }
    // Cada derivación queda listada justo después de su bloque padre.
    const principales = bloques.filter((b) => !b.satelite);
    const ordenados = [];
    for (const b of principales) { ordenados.push(b); bloques.filter((x) => x.satelite && x.padre === b.cod).forEach((x) => ordenados.push(x)); }
    bloques.splice(0, bloques.length, ...ordenados);
    const codDe = (k) => (bloques.find((b) => b.k === k) || {}).cod;
    const errBloque = errores.filter((k) => E[k].tipo === 'bloque').map((k) => {
      const e = E[k];
      let cands = [e.bloque].concat(e.alt || []);
      // Si el bloque alterno ya tiene su propio error, no se acepta como alterno.
      cands = cands.filter((b, i) => i === 0 || !errores.some((o) => o !== k && E[o].tipo === 'bloque' && E[o].bloque === b));
      return { k, cods: cands.map(codDe).filter(Boolean), principio: e.principio, correccion: e.correccion, gravedad: e.gravedad, salud: e.salud, nombre: e.nombre };
    });
    const faltan = errores.filter((k) => E[k].tipo === 'falta').map((k) => ({ k, componente: E[k].componente, principio: E[k].principio, salud: E[k].salud, nombre: E[k].nombre }));
    const aceptables = acep.map((a) => ({ cod: codDe(B.ACEPTABLES[a].bloque), texto: B.ACEPTABLES[a].texto, razon: B.ACEPTABLES[a].razon }));
    const saludAlguno = errores.some((k) => E[k].salud);
    // Sin PTAR, la descarga aguas abajo no es un error en sí misma: marcarla no penaliza.
    const neutros = errores.includes('sin_ptar') && !errores.includes('dsc_arriba') ? [codDe('dsc')] : [];

    const princKeys = [...new Set(errBloque.map((e) => e.principio).concat(faltan.map((f) => f.principio)))];
    const distractP = z.muestra(['darcy', 'bernoulli', 'arquimedes', 'ghyben', 'qmh', 'arena', 'filtro', 'contacto', 'potable', 'qmdcap'].filter((p) => !princKeys.includes(p)), nivel + 2);
    const principios = z.barajar(princKeys.concat(distractP)).map((k) => ({ k, t: B.PRINCIPIOS[k] }));
    const corrKeys = [...new Set(errBloque.map((e) => e.correccion))];
    const distractC = z.muestra(['bombeo', 'ampliar', 'pozos', 'nada', 'qmh', 'arena', 'filtro', 'contacto', 'potable', 'qmdcap'].filter((c) => !corrKeys.includes(c)), nivel + 2);
    const correcciones = z.barajar(corrKeys.concat(distractC)).map((k) => ({ k, t: B.CORRECCIONES[k] }));

    const intro = `<p>La Figura muestra el sistema propuesto por los solicitantes. Los bloques con letra «a» son derivaciones (lodos, recirculación o bypass) y no hacen parte del flujo principal de agua.</p>
      <div class="figura" data-fig="tren"></div>`;
    const aud = {
      id: 'D1.aud', tipo: 'auditoria', puntos: 10,
      enun: '<b>a) Hallazgos técnicos.</b> Marque cada bloque como correcto o inconsistente. En los inconsistentes elija el principio que se incumple y la corrección. Al final indique si falta algún componente.',
      bloques, principios, correcciones, errBloque, faltan, aceptables, neutros,
      faltantesOpciones: B.COMPONENTES_FALTANTES.slice(),
    };
    const prior = {
      id: 'D1.prior', tipo: 'prior', puntos: 5, ref: 'D1.aud',
      enun: '<b>b) Priorización y recomendación.</b> Ordene sus hallazgos de mayor a menor criticidad (1 = más crítico), indique el criterio, el elemento que parece incompleto pero es aceptable y su recomendación a la Mesa.',
      criterios: ['Salud pública', 'Continuidad del servicio', 'Impacto ambiental'], criterioOk: saludAlguno ? 0 : 1,
      recomendaciones: ['Aprobar', 'Aprobar con condiciones', 'Devolver el diseño'], recomOk: saludAlguno ? 2 : 1,
      aceptables: aceptables.map((a) => a.cod), errBloque, bloques,
    };
    const solAud = `<ul>${errBloque.map((e) => `<li><b>${e.cods.join(' o ')}</b> – ${e.nombre}: ${B.PRINCIPIOS[e.principio]} <i>Corrección:</i> ${B.CORRECCIONES[e.correccion]}</li>`).join('')}
      ${faltan.map((f) => `<li><b>Falta:</b> ${f.componente}. ${B.PRINCIPIOS[f.principio]}</li>`).join('') || '<li>No falta ningún componente.</li>'}</ul>`;
    aud.sol = solAud;
    const orden = errBloque.slice().sort((a, b) => b.gravedad - a.gravedad);
    prior.sol = `<p><b>Criterio:</b> ${prior.criterios[prior.criterioOk]}. <b>Orden sugerido:</b> ${orden.map((e, i) => `${i + 1}) ${e.cods[0]} (${e.nombre})`).join('; ')}.</p>
      <p><b>Aceptable aunque parezca incompleto:</b> ${aceptables.map((a) => `${a.cod} – ${a.texto}: ${a.razon}`).join(' ')}</p>
      <p><b>Recomendación:</b> ${prior.recomendaciones[prior.recomOk]}${saludAlguno ? ', porque hay errores que ponen en riesgo directo la salud pública y el tren debe rediseñarse.' : ', porque los errores afectan el diseño hidráulico pero no la potabilidad.'}</p>`;
    return { intro, items: [aud, prior], bloques };
  }

  // ====================== Desafío 2: caudal ambiental ======================
  function genCaso1(z, nivel) {
    for (let intento = 0; intento < 8000; intento++) {
      const s = z.u(0.7, 1.4);
      const Q = PATRON.map((q) => r2(q * s * z.u(0.9, 1.1), 2));
      const ud = z.paso(0.10, 0.28, 0.01), uw = z.paso(0.04, 0.12, 0.01), ut = z.paso(0.06, 0.16, 0.01);
      let U;
      if (nivel === 1) U = MESES.map((m, i) => ([11, 0, 1, 2].includes(i) ? ud : uw));
      else U = MESES.map((m, i) => ([1, 2].includes(i) ? ud : [11, 0, 3].includes(i) ? Math.max(ut, uw) : uw));
      const pcts = nivel === 1 ? [50, 70, 85, 90, 95, 99] : nivel === 2 ? [50, 60, 75, 90, 97, 99] : [40, 65, 80, 92, 98, 99.5];
      const sdc = s * z.u(0.92, 1.08);
      const CDC = pcts.map((p) => [p, r2(cdcBase(p) * sdc, 2)]);
      if (CDC.some((v, i) => i && v[1] >= CDC[i - 1][1])) continue;
      const solBase = z.paso(0.25, 0.45, 0.01);
      const inc = nivel === 1 ? 0 : z.elegir([15, 20, 25]);
      const SOL = MESES.map((m, i) => ([11, 0].includes(i) ? r2(solBase * (1 + inc / 100), 3) : solBase));
      const tanque = z.paso(5000, 12000, 500);
      const qmin = Math.min(...Q), imin = Q.indexOf(qmin);
      const qmed = Q.reduce((a, b) => a + b, 0) / 12;
      const crit = [{ id: 'c1', nombre: '25 % del caudal medio mensual más bajo (Res. 865 de 2004)', corto: '25 % del mes más seco', q: 0.25 * qmin }];
      const q95 = nivel === 1 ? CDC[4][1] : qDePct(CDC, 95).q;
      crit.push({ id: 'q95', nombre: 'Q95 de la curva de duración', corto: 'Q95', q: q95 });
      if (nivel === 2) crit.push({ id: 'ten', nombre: '10 % del caudal medio anual (método de Tennant)', corto: '10 % del medio anual', q: 0.10 * qmed });
      if (nivel === 3) crit.push({ id: 'q75', nombre: 'Q75 de la curva de duración (Estudio Nacional del Agua)', corto: 'Q75', q: qDePct(CDC, 75).q });
      const maxU = Math.max(...U), maxS = Math.max(...SOL);
      for (const c of crit) {
        c.disp = Q.map((q, i) => q - c.q - U[i]);
        c.falla = c.disp.map((d, i) => d < SOL[i] - 1e-9);
        c.qnec = c.q + maxU + maxS;
        c.pt = pctDeQ(CDC, c.qnec);
      }
      const ref = crit[1];
      const exig = crit.reduce((a, b) => (b.q > a.q ? b : a));
      if (nivel < 3 && exig !== ref) continue;
      if (nivel === 3 && exig.id !== 'q75') continue;
      const icrit = ref.disp.indexOf(Math.min(...ref.disp));
      const dcrit = ref.disp[icrit];
      if (!(dcrit > 0.008 && dcrit < Math.min(SOL[icrit] - 0.02, 0.3))) continue;
      if (crit.some((c) => !c.pt || Math.abs(c.pt.p - 100) < 0.5)) continue;
      const fallas = ref.falla.filter(Boolean).length;
      if (fallas < 1 || fallas > 6) continue;
      if (crit[0].q >= ref.q) continue;
      if (nivel >= 2) { const red = SOL[icrit] - dcrit; if (!(red > 0.01 && red < U[icrit] * 0.9)) continue; }
      let extra = {};
      if (nivel === 3) {
        const ceros = crit[2].disp.filter((x) => x <= 0).length;
        if (ceros < 1 || ceros > 8) continue;
        const a85 = qDePct(CDC, 85);
        const qmax = a85.q - q95 - maxU;
        if (!(qmax > 0.03)) continue;
        const U2 = U.map((u, i) => ([11, 0, 1, 2, 3].includes(i) ? r2(u * 0.7, 3) : u));
        const falla2 = Q.map((q, i) => q - ref.q - U2[i] < SOL[i] - 1e-9);
        extra = { a85, qmax, U2, falla2 };
      }
      return { Q, U, CDC, SOL, solBase, inc, tanque, crit, ref, exig, icrit, dcrit, qmin, imin, qmed, q95, maxU, maxS, ...extra };
    }
    throw new Error('No se pudo generar el Caso 1');
  }

  function genD2(z, nivel, d) {
    const { Q, U, CDC, SOL, solBase, inc, tanque, crit, ref, icrit, dcrit, maxU, maxS } = d;
    const c1 = crit[0];
    const items = [];
    const refTxt = nivel === 3 ? 'el Q95 (criterio que adopta la autoridad)' : 'el Q95 (criterio más exigente)';
    const fp = (p) => fmt(p, p % 1 ? 1 : 0);
    const interp = (p, a) => { const [p1, q1] = CDC[a.i], [p2, q2] = CDC[a.i + 1]; return `${fmt(q1)} + (${fp(p)} − ${fp(p1)})(${fmt(q2)} − ${fmt(q1)}) ÷ (${fp(p2)} − ${fp(p1)})`; };
    const tabla2 = tablaHTML(['Mes'].concat(MES3), [['Caudal del río (m³/s)'].concat(Q.map((q) => fmt(q))), ['Uso aguas arriba (m³/s)'].concat(U.map((u) => fmt(u)))], 'meses');
    const tabla3 = tablaHTML(['% del tiempo'].concat(CDC.map((c) => fp(c[0]))), [['Caudal (m³/s)'].concat(CDC.map((c) => fmt(c[1])))]);
    const solTxt = inc ? `${fmt(solBase)} m³/s continuos; en diciembre y enero (temporada turística) la solicitud sube ${inc} %, a ${fmt(SOL[0], 3)} m³/s` : `${fmt(solBase)} m³/s de forma continua todo el año`;
    const nota3 = nivel === 3 ? ' La autoridad adoptará el Q95 como caudal ambiental de la concesión; el 25 % y el Q75 se calculan para comparar.' : '';
    const intro = `<p class="tab">Tabla 2. Caudales medios mensuales multianuales (m³/s).</p>${tabla2}
      <p class="tab">Tabla 3. Curva de duración de caudales diarios: caudal que el río iguala o supera durante ese porcentaje del tiempo.</p>${tabla3}
      <ul><li>Solicitud: ${solTxt}.</li><li>Usos aguas arriba: los de la Tabla 2.</li><li>Tanque de la planta propuesta: ${fmt(tanque, 0)} m³. No hay estudio local de caudal ambiental.</li></ul>
      <p class="nota">Criterios: <b>${crit.map((c) => c.nombre).join('</b>; <b>')}</b>.${nivel >= 2 ? ' Los porcentajes que no aparecen en la Tabla 3 se interpolan linealmente.' : ''}${nota3}</p>`;
    const num = (id, enun, unidad, resp, puntos, sol, o = {}) => items.push(Object.assign({ id: 'D2.' + id, tipo: 'num', enun, unidad, resp, puntos, sol, tol: 0.02 }, o));
    const nombreMes = MESES[icrit].toLowerCase();
    const OPM = MESES.concat(['Ningún mes']);
    const marcados = (bools) => { const c = bools.map((f, i) => (f ? i : -1)).filter((i) => i >= 0); return c.length ? c : [12]; };
    const tablaDisp = (c) => tablaHTML(['Mes', 'Q río', 'Uso', 'Disponible', 'Solicitud', '¿Atiende?'], Q.map((q, i) => [MES3[i], fmt(q), fmt(U[i]), fmt(c.disp[i], 3), fmt(SOL[i], 3), c.falla[i] ? '<b class="mal">No</b>' : 'Sí']));
    const multiMeses = (id, c, pts) => items.push({ id: 'D2.' + id, tipo: 'multi', enun: `Marque los meses en que <b>no</b> puede atenderse la solicitud con el criterio «${c.corto}».`, opciones: OPM, correctas: marcados(c.falla), puntos: pts,
      sol: `Disponible = Q río − Q<sub>amb</sub> − uso, comparado con la solicitud de cada mes. No se atiende en: <b>${MESES.filter((m, i) => c.falla[i]).join(', ') || 'ningún mes'}</b>.${tablaDisp(c)}` });
    const pctItem = (id, c, pts) => {
      const a = c.pt, [p1, q1] = CDC[a.i], [p2, q2] = CDC[a.i + 1];
      num(id, `Porcentaje del tiempo en que la solicitud podría atenderse con el criterio «${c.corto}» (use el mayor uso aguas arriba y la mayor solicitud; interpole).`, '%', a.p, pts,
        `Q<sub>necesario</sub> = ${fmt(c.q, 3)} + ${fmt(maxU)} + ${fmt(maxS, 3)} = ${fmt(c.qnec, 3)} m³/s, entre ${fp(p1)} % (${fmt(q1)}) y ${fp(p2)} % (${fmt(q2)}): % = ${fp(p1)} + (${fmt(c.qnec, 3)} − ${fmt(q1)})(${fp(p2)} − ${fp(p1)}) ÷ (${fmt(q2)} − ${fmt(q1)}) = <b>${fmt(a.p, 1)} %</b>.`, { tol: 0, abs: 0.6 });
    };

    // Caudales ambientales.
    num('c1', `Caudal ambiental con el criterio «${c1.nombre}».`, 'm³/s', c1.q, nivel === 1 ? 1.5 : 1,
      `Q<sub>amb</sub> = 0,25 × Q<sub>mín mensual</sub> = 0,25 × ${fmt(d.qmin)} (${MESES[d.imin].toLowerCase()}) = <b>${fmt(c1.q, 3)} m³/s</b>.`);
    if (nivel === 1) num('q95', 'Caudal ambiental con el Q95 de la curva de duración.', 'm³/s', ref.q, 1, `Se lee directamente en la Tabla 3: Q95 = <b>${fmt(ref.q)} m³/s</b>.`);
    else num('q95', 'Caudal ambiental con el Q95 (interpole en la Tabla 3).', 'm³/s', ref.q, nivel === 2 ? 1.5 : 1, `Q95 = ${interp(95, qDePct(CDC, 95))} = <b>${fmt(ref.q, 3)} m³/s</b>.`);
    if (nivel === 2) {
      const ct = crit[2];
      num('ten', 'Caudal ambiental con el 10 % del caudal medio anual (método de Tennant).', 'm³/s', ct.q, 1,
        `Caudal medio anual = suma de los 12 meses ÷ 12 = ${fmt(d.qmed, 3)} m³/s → Q<sub>amb</sub> = 0,10 × ${fmt(d.qmed, 3)} = <b>${fmt(ct.q, 3)} m³/s</b>.`);
    }
    if (nivel === 3) {
      const c75 = crit[2];
      num('q75', 'Caudal ambiental con el Q75 (interpole en la Tabla 3).', 'm³/s', c75.q, 1, `Q75 = ${interp(75, qDePct(CDC, 75))} = <b>${fmt(c75.q, 3)} m³/s</b>.`);
      items.push(Object.assign({ id: 'D2.exig', tipo: 'opc', enun: '¿Cuál de los tres criterios es el más exigente (reserva más caudal para el río)?', puntos: 0.5,
        sol: `El más exigente es el que reserva más caudal: <b>${c75.nombre}</b> (${fmt(c75.q, 3)} m³/s, frente a ${fmt(ref.q, 3)} y ${fmt(c1.q, 3)}).` }, mezclar(z, c75.nombre, [ref.nombre, c1.nombre])));
    }
    if (nivel === 1) {
      num('d1crit', `Caudal disponible en ${nombreMes} (mes más crítico) con el criterio del 25 %.`, 'm³/s', c1.disp[icrit], 1,
        `Disponible = ${fmt(Q[icrit])} − ${fmt(c1.q, 3)} − ${fmt(U[icrit])} = <b>${fmt(c1.disp[icrit], 3)} m³/s</b>.`, { abs: 0.003 });
      num('dqcrit', `Caudal disponible en ${nombreMes} con el Q95.`, 'm³/s', ref.disp[icrit], 1,
        `Disponible = ${fmt(Q[icrit])} − ${fmt(ref.q, 3)} − ${fmt(U[icrit])} = <b>${fmt(ref.disp[icrit], 3)} m³/s</b>.`, { abs: 0.003 });
    }
    // Meses que fallan.
    multiMeses('f1', c1, nivel === 1 ? 2 : nivel === 2 ? 1.5 : 1);
    multiMeses('fref', ref, nivel === 3 ? 1.5 : 2);
    if (nivel === 3) {
      const c75 = crit[2];
      const cero = c75.disp.map((x) => x <= 0);
      items.push({ id: 'D2.cero', tipo: 'multi', enun: 'Con el Q75, ¿en qué meses no quedaría <b>ningún</b> caudal disponible para la solicitud (disponibilidad ≤ 0)?', opciones: OPM, correctas: marcados(cero), puntos: 1,
        sol: `Con Q<sub>amb</sub> = ${fmt(c75.q, 3)} m³/s la disponibilidad es nula o negativa en: <b>${MESES.filter((m, i) => cero[i]).join(', ')}</b>. Por eso un criterio tan exigente impediría cualquier concesión en esos meses.` + tablaHTML(['Mes', 'Q río', 'Uso', 'Disponible con Q75'], Q.map((q, i) => [MES3[i], fmt(q), fmt(U[i]), fmt(c75.disp[i], 3)])) });
    }
    items.push(Object.assign({ id: 'D2.porque', tipo: 'opc', enun: '¿Por qué el Q95 y el 25 % del mes más seco dan resultados distintos?', puntos: nivel === 1 ? 1.5 : 1,
      sol: 'Los promedios mensuales esconden los días más secos; la curva de duración diaria sí los muestra. Por eso el criterio que sale de ella reserva más agua.' },
      mezclar(z, 'El Q95 sale de caudales diarios y reserva el caudal que el río supera casi todos los días; el 25 % se aplica a un promedio mensual, que suaviza los mínimos.', [
        'Porque el Q95 ya descuenta los usos aguas arriba y el 25 % no.',
        'Porque el 25 % incluye la evaporación del cauce y el Q95 no.',
        'Porque la curva de duración solo usa los meses de lluvias.'])));
    // Porcentaje del tiempo.
    pctItem('pt1', c1, nivel === 3 ? 0.5 : 1.5);
    pctItem('ptq', ref, nivel === 3 ? 1 : 1.5);
    if (nivel === 3) pctItem('pt75', crit[2], 1);
    // Porcentaje de la solicitud y almacenamiento.
    if (nivel === 1) {
      const p1v = Math.min(100, (100 * Math.max(c1.disp[icrit], 0)) / SOL[icrit]);
      num('ps1', `Porcentaje de la solicitud que podría atenderse en ${nombreMes} con el 25 %.`, '%', p1v, 1,
        `${fmt(c1.disp[icrit], 3)} ÷ ${fmt(SOL[icrit], 3)} × 100 = <b>${fmt(p1v, 1)} %</b>${p1v >= 100 ? ' (se atiende completa)' : ''}.`, { tol: 0, abs: 0.6 });
      num('psq', `Porcentaje de la solicitud que podría atenderse en ${nombreMes} con el Q95.`, '%', (100 * dcrit) / SOL[icrit], 1,
        `${fmt(dcrit, 3)} ÷ ${fmt(SOL[icrit], 3)} × 100 = <b>${fmt((100 * dcrit) / SOL[icrit], 1)} %</b>.`, { tol: 0, abs: 0.6 });
      const def = SOL[icrit] - dcrit, V = def * 86400 * 7, x = V / tanque, N = Math.ceil(x - 1e-9);
      num('tanques', `¿Cuántos tanques como el propuesto harían falta para cubrir una semana del déficit de ${nombreMes} con ${refTxt}?`, 'tanques', N, 1.5,
        `Déficit = ${fmt(SOL[icrit], 3)} − ${fmt(dcrit, 3)} = ${fmt(def, 3)} m³/s → V = ${fmt(def, 3)} × 86.400 × 7 = ${fmt(V, 0)} m³ → ${fmt(V, 0)} ÷ ${fmt(tanque, 0)} = ${fmt(x, 2)} → <b>${N} tanques</b>.`, { tol: 0, abs: 0, alternos: alternosEntero(x, N) });
    } else {
      num('psx', `Porcentaje de la solicitud que podría atenderse en ${nombreMes} (mes más crítico) con ${refTxt}.`, '%', (100 * dcrit) / SOL[icrit], 1,
        `Disponible = ${fmt(Q[icrit])} − ${fmt(ref.q, 3)} − ${fmt(U[icrit])} = ${fmt(dcrit, 3)} m³/s → ${fmt(dcrit, 3)} ÷ ${fmt(SOL[icrit], 3)} × 100 = <b>${fmt((100 * dcrit) / SOL[icrit], 1)} %</b>.`, { tol: 0, abs: 0.6 });
      let V = 0; const det = [];
      ref.falla.forEach((f, i) => { if (f) { const dd = SOL[i] - Math.max(ref.disp[i], 0); V += dd * 86400 * DIAS_MES[i]; det.push(`${MES3[i]}: ${fmt(dd, 3)} × 86.400 × ${DIAS_MES[i]}`); } });
      const x = V / tanque, N = Math.ceil(x - 1e-9);
      num('vest', `Volumen total de déficit de todos los meses que fallan con ${refTxt} (use los días de cada mes; febrero = 28).`, 'm³', V, 1.5, `${det.join(' + ')} = <b>${fmt(V, 0)} m³</b>.`);
      num('tanques', '¿Cuántos tanques como el propuesto harían falta para guardar ese volumen?', 'tanques', N, nivel === 2 ? 1 : 0.5, `${fmt(V, 0)} ÷ ${fmt(tanque, 0)} = ${fmt(x, 2)} → <b>${N} tanques</b>.`, { tol: 0, abs: 0, alternos: alternosEntero(x, N) });
      if (nivel === 2) {
        const red = SOL[icrit] - dcrit;
        num('red', `¿Cuánto tendrían que reducir los regantes su toma en ${nombreMes} para atender la solicitud completa con ${refTxt}?`, 'm³/s', red, 1.5,
          `Reducción = solicitud − disponible = ${fmt(SOL[icrit], 3)} − ${fmt(dcrit, 3)} = <b>${fmt(red, 3)} m³/s</b>.`, { abs: 0.003 });
        num('redp', '¿Qué porcentaje de su uso de ese mes representa esa reducción?', '%', (100 * red) / U[icrit], 1,
          `${fmt(red, 3)} ÷ ${fmt(U[icrit])} × 100 = <b>${fmt((100 * red) / U[icrit], 1)} %</b>.`, { tol: 0, abs: 1 });
      }
      if (nivel === 3) {
        const a = d.a85;
        num('qmax', 'Caudal máximo constante que podría concederse con 85 % de garantía, con el Q95 como caudal ambiental y el mayor uso aguas arriba.', 'm³/s', d.qmax, 2,
          `Q85 = ${interp(85, a)} = ${fmt(a.q, 3)} m³/s → Q<sub>máx</sub> = Q85 − Q95 − uso máximo = ${fmt(a.q, 3)} − ${fmt(d.q95, 3)} − ${fmt(maxU)} = <b>${fmt(d.qmax, 3)} m³/s</b>.`, { abs: 0.004 });
        items.push({ id: 'D2.acuerdo', tipo: 'multi', enun: 'Si los regantes reducen su toma un 30 % de diciembre a abril, ¿en qué meses seguiría sin atenderse la solicitud con el Q95?', opciones: OPM, correctas: marcados(d.falla2), puntos: 1.5,
          sol: `Uso reducido = 0,7 × uso. Siguen fallando: <b>${MESES.filter((m, i) => d.falla2[i]).join(', ') || 'ningún mes'}</b>.` + tablaHTML(['Mes', 'Uso reducido', 'Disponible', 'Solicitud'], Q.map((q, i) => [MES3[i], fmt(d.U2[i], 3), fmt(q - ref.q - d.U2[i], 3), fmt(SOL[i], 3)])) });
      }
    }
    // Regla de operación.
    const regla = (c, respaldo) => {
      const ok = c.falla.map((f) => !f);
      const topes = c.falla.map((f, i) => (f ? `${MESES[i].toLowerCase()} máximo ${fmt(Math.max(c.disp[i], 0), 2)} m³/s` : null)).filter(Boolean);
      return `Captar la solicitud completa ${rangos(ok)}${topes.length ? '; ' + topes.join('; ') : ''}, ${respaldo ? 'con una fuente de respaldo' : 'sin fuente de respaldo'}.`;
    };
    const correcta = regla(ref, true);
    let alterna = regla(c1, false);
    if (alterna.replace('sin fuente', 'con una fuente') === correcta) alterna = 'Captar la mitad de la solicitud todo el año, sin fuente de respaldo.';
    items.push(Object.assign({ id: 'D2.regla', tipo: 'opc', enun: `Elija la regla de operación por meses que recomendaría a la Mesa (con ${refTxt}).`, puntos: 1,
      sol: `<b>${correcta}</b> La regla sale de la tabla de disponibilidad con el Q95.` },
      mezclar(z, correcta, [`Captar ${fmt(solBase)} m³/s todo el año, porque el caudal medio anual es mayor que la solicitud.`, alterna, 'Negar la concesión todo el año.'])));
    // Concepto técnico.
    const ps1 = Math.min(100, (100 * Math.max(c1.disp[icrit], 0)) / SOL[icrit]);
    items.push({ id: 'D2.concepto', tipo: 'texto', limite: 150, puntos: nivel === 1 ? 2.5 : 2,
      enun: 'Concepto técnico para la Mesa (máx. 150 palabras, para personas no especialistas): porcentaje del tiempo con cada criterio, porcentaje de la solicitud en el mes crítico, tanques necesarios, recomendación con regla por meses y una información por profundizar [P] con una limitación de la curva anual.',
      rubrica: [
        { crit: 'Da el porcentaje del tiempo con cada criterio', pts: 0.2, claves: [['tiempo', 'dias'], ['%', 'por ciento']] },
        { crit: 'Da el porcentaje de la solicitud en el mes más crítico', pts: 0.2, claves: [['solicitud', 'pedido', 'lo pedido'], [nombreMes, 'mes mas critico', 'mes critico']] },
        { crit: 'Indica cuántos tanques harían falta', pts: 0.2, claves: [['tanque']] },
        { crit: 'Recomienda y da una regla de operación por meses', pts: 0.2, claves: [['aprobar', 'devolver', 'negar', 'condiciones'], ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']] },
        { crit: 'Incluye una [P] con una limitación de la curva anual', pts: 0.2, claves: [['[p]', 'por profundizar'], ['anual', 'mensual', 'estacion', 'seco', 'lluvi']] },
      ],
      modelo: `La quebrada no alcanza para entregar la solicitud todo el año. Con el criterio del 25 % se atendería el ${fmt(c1.pt.p, 0)} % del tiempo y con el Q95, el ${fmt(ref.pt.p, 0)} %. En ${nombreMes}, el mes más crítico, se cubriría el ${fmt(ps1, 0)} % o el ${fmt((100 * dcrit) / SOL[icrit], 0)} % de lo pedido; para guardar el déficit harían falta varios tanques como el propuesto. Recomendamos aprobar con condiciones: ${correcta.charAt(0).toLowerCase() + correcta.slice(1)} [P] La curva anual mezcla meses lluviosos y secos; hace falta una curva de los meses secos.` });
    return { intro, items };
  }

  // ====================== Desafío 3: cuerpos de agua ======================
  function genD3(z, nivel) {
    const base = ['gaira', 'manzanares', 'piedras', 'guachaca', 'buritaca', 'toribio', 'cgsm', 'dulcino'];
    const ids = nivel === 1 ? base : nivel === 2 ? base.concat(['mendihuaca', 'dondiego']) : B.CUERPOS.map((c) => c.id);
    const cuerpos = B.CUERPOS.filter((c) => ids.includes(c.id)).map((c) => Object.assign({}, c));
    const letras = 'ABCDEFGHIJKL'.slice(0, cuerpos.length).split('');
    const asign = z.barajar(letras);
    cuerpos.forEach((c, i) => (c._letra = asign[i]));
    const porLetra = cuerpos.slice().sort((a, b) => a._letra.localeCompare(b._letra));
    const nombres = cuerpos.map((c) => c.nombre).sort((a, b) => a.localeCompare(b, 'es'));
    const items = [];
    const ptsId = { 1: 10, 2: 8, 3: 7 }[nivel];
    items.push({ id: 'D3.id', tipo: 'tabla', puntos: ptsId,
      enun: '<b>a) Identificación.</b> Para cada punto indique nombre, tipo y situación frente al acueducto urbano (sistema de ESSMAR). «Fuente actual» es un río del que hoy toma agua ese acueducto; «propuesta» es una fuente planteada para ampliarlo.',
      columnas: [{ titulo: 'Nombre', opciones: nombres }, { titulo: 'Tipo', opciones: ['Río', 'Humedal'] }, { titulo: 'Situación', opciones: B.SITUACIONES }],
      pesos: [0.4, 0.2, 0.4],
      filas: porLetra.map((c) => ({ etiqueta: `Punto ${c._letra}`, resp: [[nombres.indexOf(c.nombre)], [c.tipo === 'Río' ? 0 : 1], [c.sit]] })),
      sol: '<ul>' + porLetra.map((c) => `<li><b>${c._letra}</b>: ${c.nombre} – ${c.tipo} – <b>${B.SITUACIONES[c.sit]}</b>. ${c.nota}</li>`).join('') + '</ul>' });
    if (nivel >= 2) {
      const fuentes = nivel === 2 ? ['gaira', 'manzanares', 'piedras'] : ['gaira', 'manzanares', 'piedras', 'guachaca', 'buritaca'];
      const plantas = ['El Roble', 'Mamatoco', 'El Curval (propuesta)'];
      items.push({ id: 'D3.plantas', tipo: 'tabla', puntos: 2, enun: '¿A qué planta de tratamiento llega (o llegaría) el agua de cada río?',
        columnas: [{ titulo: 'Planta', opciones: plantas }], pesos: [1],
        filas: fuentes.map((f) => ({ etiqueta: B.CUERPOS.find((c) => c.id === f).nombre, resp: [[plantas.indexOf(B.PLANTAS[f])]] })),
        sol: 'Gaira → El Roble; Manzanares y Piedras → Mamatoco; Guachaca y Buritaca → nueva planta El Curval (con el Piedras).' });
    }
    if (nivel === 3) {
      items.push(Object.assign({ id: 'D3.curval', tipo: 'opc', puntos: 1, enun: '¿Qué alternativa escogió el Distrito como solución de nuevas fuentes?',
        sol: 'El Distrito escogió la combinación de ríos del norte: Piedras, Guachaca y Buritaca, con la planta El Curval.' },
        mezclar(z, 'Ríos Guachaca y Buritaca, junto al Piedras, con la planta El Curval', ['Río Magdalena con una conducción regional', 'Ríos Toribio y Córdoba', 'Una planta desalinizadora como única fuente'])));
      const opD = z.barajar(['Río Magdalena', 'Ríos Toribio y Córdoba', 'Río Guachaca', 'Río Gaira']);
      items.push({ id: 'D3.descartadas', tipo: 'multi', puntos: 1, enun: '¿Qué fuentes se plantearon en estudios anteriores y luego se descartaron?', opciones: opD, correctas: [opD.indexOf('Río Magdalena'), opD.indexOf('Ríos Toribio y Córdoba')].sort(),
        sol: 'Se plantearon el río Magdalena y los ríos Toribio y Córdoba (en Ciénaga); ninguna de esas alternativas avanzó y se optó por Guachaca y Buritaca.' });
    }
    items.push({ id: 'D3.b', tipo: 'texto', limite: 100, puntos: { 1: 5, 2: 5, 3: 4 }[nivel],
      enun: '<b>b) Criterios de decisión.</b> Elija un río que sea fuente actual y uno propuesto. En máximo 100 palabras compárelos y proponga dos criterios (uno técnico y otro socioambiental o cultural) para decidir si la nueva fuente debería aprobarse, justificando cada uno.',
      rubrica: [
        { crit: 'Compara un río fuente actual con uno propuesto', pts: 0.2, claves: [['gaira', 'manzanares', 'piedras'], ['guachaca', 'buritaca', 'toribio', 'cordoba']] },
        { crit: 'Señala una diferencia técnica (caudal en estiaje, distancia, bombeo, calidad)', pts: 0.2, claves: [['estiaje', 'caudal', 'distancia', 'lejos', 'bombeo', 'calidad', 'contamina']] },
        { crit: 'Propone y justifica un criterio técnico', pts: 0.3, claves: [['tecnic'], ['q95', 'caudal', 'demanda', 'costo', 'energia', 'bombeo']] },
        { crit: 'Propone y justifica un criterio socioambiental o cultural', pts: 0.3, claves: [['consulta previa', 'indigena', 'cultural', 'sagrad', 'comunidad', 'ambiental', 'ecosistema']] },
      ],
      modelo: 'Comparo el Manzanares (actual) con el Guachaca (propuesto). El Manzanares es corto, nace cerca de la ciudad y en estiaje casi no aporta; el Guachaca conserva más caudal, pero está lejos y exige bombeo. Criterio técnico: que su Q95, descontando el caudal ambiental y los usos, cubra la demanda del mes más seco. Criterio cultural: consulta previa con los pueblos de la Sierra, porque el río y sus sitios sagrados hacen parte de su territorio.' });
    const intro = `<p>Esquema no cartográfico de cuerpos de agua del Distrito (posiciones aproximadas, sin escala).</p><div class="figura" data-fig="mapa"></div>`;
    return { intro, items, cuerpos };
  }

  // ====================== Desafío 4: actores ======================
  function genD4(z, nivel) {
    const ids = { 1: ['corpamag', 'mininterior', 'salud', 'super', 'essmar'], 2: ['corpamag', 'mininterior', 'salud', 'super', 'essmar', 'dadsa', 'minvivienda'], 3: ['corpamag', 'mininterior', 'salud', 'super', 'essmar', 'dadsa', 'minvivienda', 'parques', 'minambiente'] }[nivel];
    const ents = z.barajar(B.ENTIDADES.filter((e) => ids.includes(e.id)));
    const funciones = z.barajar(ents.map((e) => e.fun));
    const items = [];
    items.push({ id: 'D4.ent', tipo: 'tabla', puntos: nivel === 3 ? 3 : 4,
      enun: '<b>a) Entidades.</b> Para la solicitud del Caso 1 (captación en zona rural del Distrito), indique el nivel y el trámite, concepto o control de cada entidad.',
      columnas: [{ titulo: 'Nivel', opciones: B.NIVELES }, { titulo: 'Trámite, concepto o control', opciones: funciones }], pesos: [0.4, 0.6],
      filas: ents.map((e) => ({ etiqueta: e.n, resp: [e.niveles.map((n) => B.NIVELES.indexOf(n)), [funciones.indexOf(e.fun)]] })),
      sol: '<ul>' + ents.map((e) => `<li><b>${e.n}</b> – ${e.niveles.join(' o ')}: ${e.fun}.</li>`).join('') + '</ul>' });
    if (nivel === 3) {
      items.push(Object.assign({ id: 'D4.urbano', tipo: 'opc', puntos: 1, enun: 'Si la captación quedara dentro del perímetro urbano de Santa Marta, ¿qué entidad otorgaría la concesión de aguas?',
        sol: 'Dentro del perímetro urbano la autoridad ambiental es el DADSA; en suelo rural lo es CORPAMAG.' }, mezclar(z, 'DADSA', ['CORPAMAG', 'ESSMAR', 'Superintendencia de Servicios Públicos'])));
      items.push(Object.assign({ id: 'D4.pnn', tipo: 'opc', puntos: 1, enun: 'Si la quebrada naciera dentro del Parque Nacional Natural Sierra Nevada de Santa Marta, ¿qué entidad tendría que intervenir además?',
        sol: 'Parques Nacionales Naturales administra las áreas protegidas del sistema nacional y debe pronunciarse sobre los usos dentro del parque.' }, mezclar(z, 'Parques Nacionales Naturales', ['IDEAM', 'Ministerio de Vivienda', 'ESSMAR'])));
    }
    const nAct = { 1: 3, 2: 4, 3: 5 }[nivel];
    const obligados = ['barrios', 'regantes', 'indigenas'];
    const otros = z.barajar(B.ACTORES.filter((a) => !obligados.includes(a.id)).map((a) => a.id)).slice(0, nAct - 3);
    const acts = z.barajar(B.ACTORES.filter((a) => obligados.concat(otros).includes(a.id)));
    const intereses = z.barajar(acts.map((a) => a.interes));
    items.push({ id: 'D4.act', tipo: 'tabla', puntos: nivel === 3 ? 2 : 3,
      enun: '<b>b) Actores no institucionales.</b> Indique el interés de cada actor frente a la solicitud y su posición probable.',
      columnas: [{ titulo: 'Interés', opciones: intereses }, { titulo: 'Posición probable', opciones: B.POSICIONES }], pesos: [0.5, 0.5],
      filas: acts.map((a) => ({ etiqueta: a.n, resp: [[intereses.indexOf(a.interes)], a.pos.map((p) => B.POSICIONES.indexOf(p))] })),
      sol: '<ul>' + acts.map((a) => `<li><b>${a.n}</b>: ${a.interes} → ${a.pos.join(' o ')}.</li>`).join('') + '</ul>' });
    items.push({ id: 'D4.seg', tipo: 'texto', limite: 70, puntos: 3,
      enun: '<b>c) Espacio de seguimiento</b> (máx. 70 palabras): quiénes participan, qué decide, qué información tendría sobre la mesa y cómo resolvería un desacuerdo entre una entidad y un actor no institucional.',
      rubrica: [
        { crit: 'Dice quiénes participan', pts: 0.25, claves: [['corpamag', 'autoridad', 'asociacion', 'regantes', 'indigena', 'comunidad', 'mesa', 'prestador']] },
        { crit: 'Dice qué decide', pts: 0.25, claves: [['decide', 'fija', 'define', 'aprueba', 'regla', 'cuanto se capta']] },
        { crit: 'Dice qué información tendría sobre la mesa', pts: 0.25, claves: [['caudal', 'datos', 'medicion', 'limnim', 'informacion', 'calidad']] },
        { crit: 'Explica cómo resuelve un desacuerdo', pts: 0.25, claves: [['desacuerdo', 'conflicto', 'no acuerdan', 'mediacion', 'media', 'concepto']] },
      ],
      modelo: 'Comité de seguimiento: CORPAMAG, la asociación, los regantes, un delegado indígena y la Mesa Académica. Cada mes fija cuánto se capta según la regla de operación. Revisa el caudal medido en una estación limnimétrica, el caudal ambiental, lo captado por cada usuario y la calidad del agua. Si una entidad y un actor no acuerdan, la Mesa revisa los datos y emite concepto; si persiste, decide CORPAMAG.' });
    return { intro: '', items };
  }

  // ====================== Desafío 5: acuífero ======================
  function genD5(z, nivel) {
    for (let intento = 0; intento < 20000; intento++) {
      const A = z.ent(30, 70), Sy = z.paso(0.08, 0.20, 0.01), Vlat = z.paso(2.0, 5.0, 0.1) * 1e6;
      const qq = z.paso(0.06, 0.20, 0.01), dq = z.elegir([150, 180, 210, 240, 270]);
      const P = z.paso(600, 1300, 10), inf = z.ent(10, 22);
      const nP = z.ent(8, 16), qp = z.elegir([20, 25, 30, 35, 40]), hop = z.elegir([16, 18, 20, 22, 24]), dias = z.elegir([300, 310, 320, 330, 340, 350, 365]);
      const Vmar = z.paso(3.0, 6.0, 0.1) * 1e6, h0 = z.paso(0.70, 1.40, 0.05);
      const Am2 = A * 1e6;
      const Vq = qq * 86400 * dq, Vr = (P / 1000) * (inf / 100) * Am2, Vpozo = (qp / 1000) * hop * 3600 * dias, Vb = nP * Vpozo;
      let Vret = 0, ha = 0, lam = 0, ret = 0, Vmr = 0, qmar = 0, dmar = 0;
      if (nivel >= 2) { ha = z.paso(300, 900, 50); lam = z.paso(600, 1200, 50); ret = z.ent(10, 25); Vret = ha * 1e4 * (lam / 1000) * (ret / 100); }
      if (nivel === 3) { qmar = z.paso(0.03, 0.10, 0.01); dmar = z.elegir([120, 150, 180, 200]); Vmr = qmar * 86400 * dmar; }
      const E = Vlat + Vq + Vr + Vret + Vmr, S = Vb + Vmar, dV = E - S, dh = dV / (Am2 * Sy), hf = h0 + dh;
      if (!(dV < 0)) continue;
      if (nivel === 1 && !(dh >= -0.6 && dh <= -0.12)) continue;
      if (nivel >= 2 && !(dh >= -0.45 && dh <= -0.08)) continue;
      if (!(hf > 0.2)) continue;
      const L = z.ent(5, 9);
      let top, bot, escenario;
      if (nivel === 2 && z.r() < 0.55) {
        bot = Math.floor(40 * hf) - z.ent(1, 4); top = bot - L; escenario = 'aun_segura';
        if (top < 4) continue;
        const tb = (h0 - bot / 40) / -dh;
        if (!(tb > 1.3 && tb < 8)) continue;
      } else if (nivel === 2) {
        escenario = 'saliniza';
        top = Math.ceil(40 * hf) + z.ent(1, 3); bot = top + L;
        if (!(bot < 40 * h0 - 0.5)) continue;
      } else {
        escenario = z.r() < 0.8 ? 'saliniza' : 'segura';
        if (escenario === 'saliniza') {
          top = Math.ceil(40 * hf) + z.ent(1, 3); bot = top + L;
          if (!(bot < 40 * h0 - 0.5)) continue;
        } else {
          bot = Math.floor(40 * hf) - z.ent(1, 3); top = bot - L;
          if (top < 4) continue;
        }
      }
      const z0 = 40 * h0, z1 = 40 * hf;
      const Nmax = Math.floor((E - Vmar) / Vpozo + 1e-9);
      if (!(Nmax >= 1 && Nmax < nP)) continue;
      let extra = {};
      if (nivel === 3) {
        const hmax = (E - Vmar) / (nP * (qp / 1000) * 3600 * dias);
        if (!(hmax > 4 && hmax < hop - 0.5)) continue;
        const hseg = bot / 40 + 0.1;
        const dVreq = ((hseg - hf) * Am2 * Sy) / 2;
        const Nrec = Math.floor((E - Vmar - dVreq) / Vpozo + 1e-9);
        if (!(hseg > hf && Nrec >= 1 && Nrec < Nmax)) continue;
        extra = { hmax, hseg, dVreq, Nrec };
      }
      return { A, Am2, Sy, Vlat, qq, dq, P, inf, nP, qp, hop, dias, Vmar, h0, Vq, Vr, Vpozo, Vb, Vret, ha, lam, ret, Vmr, qmar, dmar, E, S, dV, dh, hf, top, bot, escenario, z0, z1, Nmax, ...extra };
    }
    throw new Error('No se pudo generar el Desafío 5');
  }

  function itemsD5(z, nivel, d) {
    const items = [];
    const num = (id, enun, unidad, resp, puntos, sol, o = {}) => items.push(Object.assign({ id: 'D5.' + id, tipo: 'num', enun, unidad, resp, puntos, sol, tol: 0.02 }, o));
    const p = { 1: { vq: 1.5, vr: 1.5, vb: 2, dv: 2, dh: 2, hf: 0.5, inf: 0.5, z0: 1.5, z1: 1.5, poz: 2, n: 3, imp: 2 },
      2: { vq: 1, vr: 1, vret: 1.5, vb: 1.5, dv: 1.5, dh: 1.5, hf: 0.5, inf: 0.5, z0: 1, z1: 1, tb: 2, hseg: 1, n: 3, imp: 2, poz: 1 },
      3: { vq: 1, vr: 1, vret: 1, vmr: 1, vb: 1, dv: 1.5, dh: 1.5, hf: 0.5, z1: 1, poz: 1.5, n: 2, hmax: 2, nrec: 3, imp: 2 } }[nivel];
    num('vq', 'Aporte anual de la quebrada.', 'm³/año', d.Vq, p.vq, `V = ${fmt(d.qq)} m³/s × 86.400 s/día × ${d.dq} días = <b>${fmt(d.Vq, 0)} m³/año</b>.`);
    num('vr', 'Recarga anual por lluvia.', 'm³/año', d.Vr, p.vr, `P = ${fmt(d.P, 0)} mm = ${fmt(d.P / 1000, 3)} m; A = ${d.A} km² = ${fmt(d.Am2, 0)} m² → V = ${fmt(d.P / 1000, 3)} × ${fmt(d.inf / 100, 2)} × ${fmt(d.Am2, 0)} = <b>${fmt(d.Vr, 0)} m³/año</b>.`);
    if (nivel >= 2) num('vret', 'Recarga anual por retorno de riego.', 'm³/año', d.Vret, p.vret, `${fmt(d.ha, 0)} ha = ${fmt(d.ha * 1e4, 0)} m²; lámina ${fmt(d.lam, 0)} mm = ${fmt(d.lam / 1000, 3)} m → V = ${fmt(d.ha * 1e4, 0)} × ${fmt(d.lam / 1000, 3)} × ${fmt(d.ret / 100, 2)} = <b>${fmt(d.Vret, 0)} m³/año</b>.`);
    if (nivel === 3) num('vmr', 'Recarga anual de la laguna de infiltración (recarga gestionada).', 'm³/año', d.Vmr, p.vmr, `V = ${fmt(d.qmar)} m³/s × 86.400 × ${d.dmar} días = <b>${fmt(d.Vmr, 0)} m³/año</b>.`);
    num('vb', 'Volumen bombeado en el año.', 'm³/año', d.Vb, p.vb, `${d.nP} × ${d.qp} L/s = ${fmt((d.nP * d.qp) / 1000, 3)} m³/s; ${d.hop} h × 3.600 = ${fmt(d.hop * 3600, 0)} s/día → V = ${fmt((d.nP * d.qp) / 1000, 3)} × ${fmt(d.hop * 3600, 0)} × ${d.dias} = <b>${fmt(d.Vb, 0)} m³/año</b>.`);
    const entradas = [`flujo lateral ${fmt(d.Vlat, 0)}`, `quebrada ${fmt(d.Vq, 0)}`, `lluvia ${fmt(d.Vr, 0)}`].concat(nivel >= 2 ? [`retorno de riego ${fmt(d.Vret, 0)}`] : []).concat(nivel === 3 ? [`laguna ${fmt(d.Vmr, 0)}`] : []);
    num('dv', 'Cambio de almacenamiento del acuífero ΔVsub (con signo).', 'm³/año', d.dV, p.dv, `Entradas = ${entradas.join(' + ')} = ${fmt(d.E, 0)} m³/año; Salidas = bombeo ${fmt(d.Vb, 0)} + mar ${fmt(d.Vmar, 0)} = ${fmt(d.S, 0)} m³/año → ΔV = <b>${fmt(d.dV, 0)} m³/año</b>.`);
    num('dh', 'Cambio del nivel freático Δh (con signo).', 'm', d.dh, p.dh, `Δh = ΔV ÷ (A · Sy) = ${fmt(d.dV, 0)} ÷ (${fmt(d.Am2, 0)} × ${fmt(d.Sy, 2)}) = <b>${fmt(d.dh, 3)} m</b>.`, { abs: 0.006 });
    num('hf', 'Nivel freático al final del año.', 'msnm', d.hf, p.hf, `${fmt(d.h0, 2)} + (${fmt(d.dh, 3)}) = <b>${fmt(d.hf, 3)} msnm</b>.`, { abs: 0.006 });
    if (p.inf) {
      const ops = z.barajar(['El nivel freático está por debajo del fondo del cauce: el agua pasa del cauce al acuífero.', 'El nivel freático está por encima del cauce: el acuífero alimenta la quebrada.', 'La quebrada pierde agua por evaporación, no hacia el acuífero.', 'Ocurre solo cuando el acuífero está confinado.']);
      items.push({ id: 'D5.inf', tipo: 'opc', enun: '¿Qué condición hace que la quebrada sea influente (perdedora)?', opciones: ops, correcta: ops.indexOf('El nivel freático está por debajo del fondo del cauce: el agua pasa del cauce al acuífero.'), puntos: p.inf,
        sol: 'Es influente cuando el nivel freático está por debajo del cauce: el gradiente va del cauce al acuífero.' });
    }
    if (p.z0) num('z0', 'Profundidad de la interfaz agua dulce–agua salada al inicio del año (Ghyben-Herzberg).', 'm bajo el nivel del mar', d.z0, p.z0, `z = 40 × ${fmt(d.h0, 2)} = <b>${fmt(d.z0, 1)} m</b>.`);
    num('z1', 'Profundidad de la interfaz al final del año.', 'm bajo el nivel del mar', d.z1, p.z1, `z = 40 × ${fmt(d.hf, 3)} = <b>${fmt(d.z1, 1)} m</b>.`, { abs: 0.3 });
    // Estado de los pozos.
    const OP = ['La interfaz sube por encima de la rejilla: los pozos bombean agua salobre.', 'La interfaz queda dentro de la rejilla: los pozos mezclan agua dulce y salada.', 'La interfaz sigue por debajo de la rejilla: los pozos aún captan agua dulce, aunque la interfaz sube.', 'La interfaz baja y la calidad del agua mejora.'];
    let ok;
    if (d.z1 < d.top) ok = 0; else if (d.z1 <= d.bot) ok = 1; else ok = 2;
    items.push({ id: 'D5.poz', tipo: 'opc', enun: `Los pozos costeros tienen la rejilla entre ${d.top} y ${d.bot} m bajo el nivel del mar. ¿Qué ocurre al final del año?`, opciones: OP, correcta: ok, puntos: p.poz,
      sol: `Interfaz final a ${fmt(d.z1, 1)} m; rejilla entre ${d.top} y ${d.bot} m → <b>${OP[ok]}</b> Para proteger toda la rejilla se necesita h ≥ ${d.bot} ÷ 40 = ${fmt(d.bot / 40, 3)} m.` });
    if (nivel === 2 && d.escenario === 'saliniza') {
      const sube = d.bot / 40 - d.hf;
      num('sube', 'Desde el nivel final, ¿cuánto tendría que subir el nivel freático para que toda la rejilla vuelva a quedar en agua dulce?', 'm', sube, p.tb,
        `Toda la rejilla queda en agua dulce cuando z ≥ ${d.bot} m, es decir h ≥ ${d.bot} ÷ 40 = ${fmt(d.bot / 40, 3)} m → subida = ${fmt(d.bot / 40, 3)} − ${fmt(d.hf, 3)} = <b>${fmt(sube, 3)} m</b>.`, { abs: 0.006 });
      num('hseg', 'Nivel freático mínimo para que toda la rejilla quede en agua dulce.', 'msnm', d.bot / 40, p.hseg, `h = ${d.bot} ÷ 40 = <b>${fmt(d.bot / 40, 3)} msnm</b>.`, { abs: 0.005 });
    } else if (nivel === 2) {
      const tb = (d.h0 - d.bot / 40) / -d.dh;
      num('tb', 'Si el balance se repite cada año, ¿en cuántos años la interfaz llega al fondo de la rejilla?', 'años', tb, p.tb, `La interfaz llega al fondo cuando h = ${d.bot} ÷ 40 = ${fmt(d.bot / 40, 3)} m → t = (${fmt(d.h0, 2)} − ${fmt(d.bot / 40, 3)}) ÷ ${fmt(-d.dh, 3)} = <b>${fmt(tb, 1)} años</b>.`, { tol: 0.03 });
      num('hseg', 'Nivel freático mínimo para que toda la rejilla quede en agua dulce.', 'msnm', d.bot / 40, p.hseg, `h = ${d.bot} ÷ 40 = <b>${fmt(d.bot / 40, 3)} msnm</b>.`, { abs: 0.005 });
    }
    num('n', 'Número máximo de pozos (mismo caudal y régimen) para que el nivel deje de descender sin reducir la descarga al mar.', 'pozos', d.Nmax, p.n,
      `Bombeo máximo = Entradas − descarga al mar = ${fmt(d.E, 0)} − ${fmt(d.Vmar, 0)} = ${fmt(d.E - d.Vmar, 0)} m³/año; por pozo ${fmt(d.Vpozo, 0)} m³/año → N = ${fmt((d.E - d.Vmar) / d.Vpozo, 2)} → <b>${d.Nmax} pozos</b> (se redondea hacia abajo).`, { tol: 0, abs: 0, alternos: alternosEntero((d.E - d.Vmar) / d.Vpozo, d.Nmax) });
    if (nivel === 3) {
      num('hmax', `Si se mantienen los ${d.nP} pozos, ¿cuántas horas diarias podrían operar para que el nivel no descienda?`, 'h/día', d.hmax, p.hmax,
        `h = (Entradas − mar) ÷ (n · q · 3.600 · días) = ${fmt(d.E - d.Vmar, 0)} ÷ (${d.nP} × ${fmt(d.qp / 1000, 3)} × 3.600 × ${d.dias}) = <b>${fmt(d.hmax, 2)} h/día</b>.`, { tol: 0.03 });
      num('nrec', `¿Cuántos pozos podrían operar para que, partiendo del nivel final, en 2 años el nivel suba hasta ${fmt(d.hseg, 3)} msnm (rejilla protegida con 0,10 m de margen)?`, 'pozos', d.Nrec, p.nrec,
        `ΔV necesario por año = (${fmt(d.hseg, 3)} − ${fmt(d.hf, 3)}) × ${fmt(d.Am2, 0)} × ${fmt(d.Sy, 2)} ÷ 2 = ${fmt(d.dVreq, 0)} m³/año; bombeo permitido = ${fmt(d.E, 0)} − ${fmt(d.Vmar, 0)} − ${fmt(d.dVreq, 0)} = ${fmt(d.E - d.Vmar - d.dVreq, 0)} → N = ${fmt((d.E - d.Vmar - d.dVreq) / d.Vpozo, 2)} → <b>${d.Nrec} pozos</b>.`, { tol: 0, abs: 0, alternos: alternosEntero((d.E - d.Vmar - d.dVreq) / d.Vpozo, d.Nrec) });
    }
    const IMP = ['El acuífero sirve solo como respaldo parcial y temporal en estiaje, con menos pozos y alejados de la costa.', 'El acuífero puede ser la fuente principal todo el año sin riesgo.', 'Basta con profundizar los pozos para evitar la intrusión.', 'La intrusión se corrige sola en la época de lluvias, sin cambiar el bombeo.'];
    const ops = z.barajar(IMP);
    items.push({ id: 'D5.imp', tipo: 'opc', enun: '¿Qué implica el resultado para usar el acuífero como respaldo del Caso 1?', opciones: ops, correcta: ops.indexOf(IMP[0]), puntos: p.imp,
      sol: `Con ${d.Nmax} pozos como máximo el acuífero no puede cubrir solo el déficit; profundizar los pozos los acerca a la interfaz y empeora la salinización. <b>${IMP[0]}</b>` });
    const intro = `<ul><li>Área del acuífero libre costero: ${d.A} km²; rendimiento específico Sy = ${fmt(d.Sy, 2)}.</li>
      <li>Entradas: flujo lateral desde la ladera = ${fmt(d.Vlat, 0)} m³/año; una quebrada pierde hacia el acuífero ${fmt(d.qq)} m³/s durante ${d.dq} días; lluvia P = ${fmt(d.P, 0)} mm/año, de la cual se infiltra el ${d.inf} %${nivel >= 2 ? `; retorno de riego: ${fmt(d.ha, 0)} ha regadas con una lámina de ${fmt(d.lam, 0)} mm/año, de la que vuelve al acuífero el ${d.ret} %` : ''}${nivel === 3 ? `; una laguna de recarga gestionada infiltra ${fmt(d.qmar)} m³/s durante ${d.dmar} días` : ''}.</li>
      <li>Salidas: ${d.nP} pozos de ${d.qp} L/s que operan ${d.hop} h diarias durante ${d.dias} días al año; descarga natural al mar = ${fmt(d.Vmar, 0)} m³/año.</li>
      <li>Nivel freático inicial en la franja costera: +${fmt(d.h0, 2)} msnm. Rejilla de los pozos costeros: entre ${d.top} y ${d.bot} m bajo el nivel del mar.</li></ul>`;
    return { intro, items };
  }

  // ====================== Desafío 6: acueducto ======================
  const CURVA_HORARIA = [0.45, 0.40, 0.38, 0.38, 0.45, 0.70, 1.10, 1.45, 1.50, 1.35, 1.25, 1.20, 1.25, 1.20, 1.10, 1.05, 1.10, 1.25, 1.40, 1.35, 1.15, 0.95, 0.75, 0.55];
  function genD6(z, nivel, qrio) {
    for (let intento = 0; intento < 5000; intento++) {
      const P0 = z.paso(13000, 90000, 100), r = z.paso(1.0, 3.0, 0.1), n = z.elegir([20, 25, 30]);
      const dn = z.elegir([100, 110, 120, 130, 140, 150]), pp = z.elegir([20, 25]);
      const k1 = 1.2, reg = z.elegir([25, 30, 33]), pur = z.elegir([65, 70]), diasC = z.elegir([30, 45, 60]);
      let C = z.elegir([1.5, 2.0, 2.5, 3.0]), dem = 0, res = 0;
      const turb = z.ent(150, 400), ce = z.ent(1800, 4500);
      const Pf = P0 * (1 + r / 100) ** n;
      const flot = nivel >= 2 ? z.ent(15, 35) : 0;
      const Pd = Pf * (1 + flot / 100);
      const db = dn / (1 - pp / 100);
      let k2 = 1.5, curva = null, Vreg = null, Vpct = null, masa = null;
      const Qmd = (Pd * db) / 86400, QMD = k1 * Qmd;
      if (nivel === 3) {
        const raw = CURVA_HORARIA.map((c) => c * z.u(0.95, 1.05));
        const m = raw.reduce((a, b) => a + b, 0) / 24;
        curva = raw.map((c) => r2(c / m, 2));
        const m2 = curva.reduce((a, b) => a + b, 0) / 24;
        curva = curva.map((c) => r2(c / m2, 2));
        if (Math.abs(curva.reduce((a, b) => a + b, 0) - 24) > 0.06) continue;
        k2 = Math.max(...curva);
        let Sacc = 0, smax = 0, smin = 0, hmx = 0, hmn = 0;
        curva.forEach((c, h) => { Sacc += (1 - c) * (QMD / 1000) * 3600; if (Sacc > smax) { smax = Sacc; hmx = h + 1; } if (Sacc < smin) { smin = Sacc; hmn = h + 1; } });
        Vreg = smax - smin; Vpct = (100 * Vreg) / ((QMD / 1000) * 86400);
        masa = { smax, smin, hmx, hmn };
      }
      const QMH = k2 * QMD;
      if (nivel >= 2) { dem = z.paso(0.8, 2.0, 0.1); res = z.paso(0.5, 1.5, 0.1); C = r2(dem + res, 1); }
      const V = nivel === 3 ? Vreg : (reg / 100) * (QMD / 1000) * 86400;
      const horas = V / (QMH / 1000) / 3600;
      const mCl = (C * QMD * 86400) / 1e6, hip = (mCl / (pur / 100)) * diasC;
      const pctQ = (100 * qrio) / QMD, hab = (qrio * 86400) / (k1 * db);
      if (!(pctQ > 2 && pctQ < 95)) continue;
      let extra = {};
      if (nivel >= 2) {
        const Cr = z.ent(250, 600);
        const fmax = (100 * (1000 - Cr)) / (ce - Cr);
        const ppn = pp - 10, red = 100 * (1 - (1 - pp / 100) / (1 - ppn / 100));
        extra = { Cr, fmax, ppn, red };
      }
      if (nivel === 3) {
        const Qmd0 = (k1 * P0 * db) / 86400;
        const cap = Math.round(Qmd0 * z.u(1.15, 1.55));
        const nst = Math.log(cap / Qmd0) / Math.log(1 + r / 100);
        if (!(nst > 4 && nst < n)) continue;
        extra.cap = cap; extra.nst = nst; extra.Qmd0 = Qmd0;
      }
      return { P0, r, n, dn, pp, k1, k2, reg, pur, diasC, C, dem, res, turb, ce, Pf, flot, Pd, db, Qmd, QMD, QMH, curva, Vreg, Vpct, masa, V, horas, mCl, hip, qrio, pctQ, hab, ...extra };
    }
    throw new Error('No se pudo generar el Desafío 6');
  }

  function itemsD6(z, nivel, d, critTxt) {
    const items = [];
    const num = (id, enun, unidad, resp, puntos, sol, o = {}) => items.push(Object.assign({ id: 'D6.' + id, tipo: 'num', enun, unidad, resp, puntos, sol, tol: 0.02 }, o));
    const p = { 1: { pf: 1, db: 1, qmd: 0.5, QMD: 0.75, QMH: 0.75, v: 1.5, h: 1.5, comp: 1, c: 0, cl: 2, hip: 2, pq: 2, hab: 2, proc: 2.5, tec: 0.5, jus: 1 },
      2: { pf: 0.75, pd: 0.75, db: 0.5, QMD: 1, QMH: 1, v: 1, h: 1, comp: 1, red: 1, c: 1, cl: 1.5, hip: 1.5, pq: 1, hab: 1, fmax: 2, proc: 2.5, tec: 0.5, jus: 1 },
      3: { pf: 0.5, pd: 1, db: 0.5, QMD: 1, QMH: 1, k2: 0.5, v: 2, vp: 0.5, h: 1, nst: 1.5, c: 0.5, cl: 1, hip: 1, pq: 0.5, hab: 1, fmax: 1.5, proc: 2.5, tec: 0.5, jus: 1, comp: 1 } }[nivel];
    num('pf', `Población residente de diseño a ${d.n} años.`, 'hab', d.Pf, p.pf, `P<sub>f</sub> = ${fmt(d.P0, 0)} × (1 + ${fmt(d.r / 100, 3)})<sup>${d.n}</sup> = ${fmt(d.P0, 0)} × ${fmt((1 + d.r / 100) ** d.n, 4)} = <b>${fmt(d.Pf, 0)} hab</b>.`, { tol: 0.005 });
    if (p.pd) num('pd', 'Población de diseño incluyendo la población flotante de temporada alta.', 'hab', d.Pd, p.pd, `${fmt(d.Pf, 0)} × (1 + ${fmt(d.flot / 100, 2)}) = <b>${fmt(d.Pd, 0)} hab</b>.`, { tol: 0.006 });
    num('db', 'Dotación bruta.', 'L/hab·día', d.db, p.db, `d<sub>bruta</sub> = ${d.dn} ÷ (1 − ${fmt(d.pp / 100, 2)}) = <b>${fmt(d.db, 2)} L/hab·día</b>.`, { tol: 0.005 });
    if (p.qmd) num('qmd', 'Caudal medio diario Qmd.', 'L/s', d.Qmd, p.qmd, `Qmd = ${fmt(d.Pd, 0)} × ${fmt(d.db, 2)} ÷ 86.400 = <b>${fmt(d.Qmd, 2)} L/s</b>.`);
    num('QMD', 'Caudal máximo diario QMD.', 'L/s', d.QMD, p.QMD, `Qmd = ${fmt(d.Pd, 0)} × ${fmt(d.db, 2)} ÷ 86.400 = ${fmt(d.Qmd, 2)} L/s → QMD = 1,20 × ${fmt(d.Qmd, 2)} = <b>${fmt(d.QMD, 2)} L/s</b>.`);
    if (nivel === 3) {
      num('QMH', 'Caudal máximo horario QMH según la curva horaria.', 'L/s', d.QMH, p.QMH, `El mayor coeficiente horario es ${fmt(d.k2, 2)} → QMH = ${fmt(d.k2, 2)} × ${fmt(d.QMD, 2)} = <b>${fmt(d.QMH, 2)} L/s</b>.`);
      num('k2', 'Coeficiente k2 que resulta de la curva horaria.', '', d.k2, p.k2, `k2 = QMH ÷ QMD = <b>${fmt(d.k2, 2)}</b>.`, { tol: 0, abs: 0.006 });
      num('v', 'Volumen de regulación por el método de la curva de masa (suministro constante igual al QMD).', 'm³', d.Vreg, p.v, `Hora a hora, desde las 0 h, se acumula (1 − c<sub>h</sub>) × QMD × 3.600 = (1 − c<sub>h</sub>) × ${fmt((d.QMD / 1000) * 3600, 1)} m³. Máximo acumulado: +${fmt(d.masa.smax, 0)} m³ (a las ${d.masa.hmx} h); mínimo: −${fmt(-d.masa.smin, 0)} m³ (a las ${d.masa.hmn} h) → V = ${fmt(d.masa.smax, 0)} + ${fmt(-d.masa.smin, 0)} = <b>${fmt(d.Vreg, 0)} m³</b>.`, { tol: 0.03 });
      num('vp', 'Ese volumen, como porcentaje del volumen consumido en el día de máximo consumo.', '%', d.Vpct, p.vp, `${fmt(d.Vreg, 0)} ÷ (${fmt(d.QMD / 1000, 4)} × 86.400) × 100 = <b>${fmt(d.Vpct, 1)} %</b>.`, { tol: 0, abs: 0.8 });
    } else {
      num('QMH', 'Caudal máximo horario QMH.', 'L/s', d.QMH, p.QMH, `QMH = 1,50 × ${fmt(d.QMD, 2)} = <b>${fmt(d.QMH, 2)} L/s</b>.`);
      num('v', 'Volumen del tanque.', 'm³', d.V, p.v, `V = ${fmt(d.reg / 100, 2)} × ${fmt(d.QMD / 1000, 5)} m³/s × 86.400 = <b>${fmt(d.V, 0)} m³</b>.`);
    }
    num('h', 'Si la conducción falla en la hora de máximo consumo, ¿cuántas horas sostendría el tanque lleno el QMH?', 'h', d.horas, p.h, `${fmt(d.V, 0)} ÷ ${fmt(d.QMH / 1000, 5)} ÷ 3.600 = <b>${fmt(d.horas, 2)} h</b>.`);
    if (p.comp) {
      const comps = [['Captación', 0], ['Desarenador', 0], ['Planta de tratamiento', 0], ['Conducción al tanque', 0], ['Red de distribución', 1]];
      items.push({ id: 'D6.comp', tipo: 'tabla', puntos: p.comp, enun: '¿Con qué caudal se diseña cada componente?', columnas: [{ titulo: 'Caudal de diseño', opciones: ['QMD (la captación hasta 2·QMD)', 'QMH'] }], pesos: [1],
        filas: comps.map(([n, k]) => ({ etiqueta: n, resp: [[k]] })), sol: 'Captación, desarenador, planta y conducción: QMD (entregan caudal continuo y el tanque absorbe los picos). Red de distribución: QMH (entrega el pico horario a los usuarios).' });
    }
    if (p.red) num('red', `Si las pérdidas bajan de ${d.pp} % a ${d.ppn} %, ¿en qué porcentaje se reduce el QMD?`, '%', d.red, p.red, `El QMD es proporcional a 1 ÷ (1 − %p): reducción = 1 − (1 − ${fmt(d.pp / 100, 2)}) ÷ (1 − ${fmt(d.ppn / 100, 2)}) = <b>${fmt(d.red, 1)} %</b>.`, { tol: 0, abs: 0.4 });
    if (p.nst) num('nst', `La planta actual trata ${fmt(d.cap, 0)} L/s. ¿En cuántos años el QMD de la población residente supera esa capacidad?`, 'años', d.nst, p.nst, `QMD hoy = 1,20 × ${fmt(d.P0, 0)} × ${fmt(d.db, 2)} ÷ 86.400 = ${fmt(d.Qmd0, 2)} L/s → n = ln(${fmt(d.cap, 0)} ÷ ${fmt(d.Qmd0, 2)}) ÷ ln(1 + ${fmt(d.r / 100, 3)}) = <b>${fmt(d.nst, 1)} años</b>.`, { tol: 0.03 });
    if (p.c) num('c', 'Dosis de cloro que debe aplicarse.', 'mg/L', d.C, p.c, `Dosis = demanda + residual = ${fmt(d.dem, 1)} + ${fmt(d.res, 1)} = <b>${fmt(d.C, 1)} mg/L</b>.`, { tol: 0, abs: 0.01 });
    num('cl', 'Masa diaria de cloro aplicada al QMD.', 'kg/día', d.mCl, p.cl, `${fmt(d.C, 1)} × ${fmt(d.QMD, 2)} × 86.400 ÷ 1.000.000 = <b>${fmt(d.mCl, 2)} kg/día</b>.`);
    num('hip', `Hipoclorito de calcio comercial al ${d.pur} % que debe comprarse para ${d.diasC} días.`, 'kg', d.hip, p.hip, `${fmt(d.mCl, 2)} ÷ ${fmt(d.pur / 100, 2)} × ${d.diasC} = <b>${fmt(d.hip, 0)} kg</b>.`);
    num('pq', `Con el caudal disponible del Desafío 2 en el mes más crítico (${critTxt}), ¿qué porcentaje del QMD podría cubrir el río?`, '%', d.pctQ, p.pq, `${fmt(d.qrio, 1)} L/s ÷ ${fmt(d.QMD, 2)} L/s × 100 = <b>${fmt(d.pctQ, 1)} %</b>.`, { tol: 0.025 });
    num('hab', '¿A cuántos habitantes alcanzaría ese caudal en el día de máximo consumo (dotación bruta y k1 de este desafío)?', 'hab', d.hab, p.hab, `${fmt(d.qrio, 1)} × 86.400 ÷ (1,20 × ${fmt(d.db, 2)}) = <b>${fmt(d.hab, 0)} hab</b>.`, { tol: 0.025 });
    if (p.fmax) num('fmax', `El agua del río tiene ${fmt(d.Cr, 0)} µS/cm y la de los pozos costeros ${fmt(d.ce, 0)} µS/cm. ¿Qué fracción máxima de agua de pozo puede mezclarse para no superar 1.000 µS/cm?`, '%', d.fmax, p.fmax, `1.000 = f × ${fmt(d.ce, 0)} + (1 − f) × ${fmt(d.Cr, 0)} → f = (1.000 − ${fmt(d.Cr, 0)}) ÷ (${fmt(d.ce, 0)} − ${fmt(d.Cr, 0)}) = <b>${fmt(d.fmax, 1)} %</b>.`, { tol: 0, abs: 0.5 });
    items.push({ id: 'D6.proc', tipo: 'tabla', puntos: p.proc, enun: `En una creciente el agua cruda llega con ${d.turb} UNT; en estiaje, al mezclar agua de pozos costeros, la conductividad sube a ${fmt(d.ce, 0)} µS/cm. ¿Qué procesos ayudan a reducir cada parámetro?`,
      columnas: [{ titulo: `¿Reduce los ${d.turb} UNT?`, opciones: ['Sí', 'No'] }, { titulo: `¿Reduce los ${fmt(d.ce, 0)} µS/cm?`, opciones: ['Sí', 'No'] }], pesos: [0.5, 0.5],
      filas: B.PROCESOS.map((pr) => ({ etiqueta: `${pr.n}<br><small>${pr.logra}</small>`, resp: [[pr.unt === 'Sí' ? 0 : 1], [pr.ce === 'Sí' ? 0 : 1]] })),
      sol: 'La turbiedad (coloides) la quitan la coagulación-floculación, la sedimentación y la filtración; el desarenador solo retira arena y el cloro desinfecta. Ningún proceso convencional reduce la conductividad: son sales disueltas (máximo 1.000 µS/cm, Res. 2115 de 2007).' });
    const T = ['Ósmosis inversa', 'Más dosis de coagulante', 'Filtración lenta', 'Cloración en dos etapas'];
    const ot = z.barajar(T);
    items.push({ id: 'D6.tec', tipo: 'opc', puntos: p.tec, enun: '¿Qué tecnología se requeriría para la conductividad?', opciones: ot, correcta: ot.indexOf(T[0]), sol: 'Ósmosis inversa: una membrana separa las sales disueltas aplicando una presión mayor que la presión osmótica.' });
    const J = ['La turbiedad protege a los microorganismos y consume cloro; sobre agua filtrada el cloro actúa con menos dosis y deja residual.', 'El cloro ayuda a sedimentar los flóculos.', 'Al inicio del tren el cloro se evaporaría.', 'Así el cloro reduce también la conductividad.'];
    const oj = z.barajar(J);
    items.push({ id: 'D6.jus', tipo: 'opc', puntos: p.jus, enun: '¿Por qué la desinfección debe ir al final del tren de tratamiento?', opciones: oj, correcta: oj.indexOf(J[0]), sol: J[0] });
    const curvaTxt = d.curva ? `<p class="tab">Coeficientes horarios de consumo (consumo de cada hora ÷ consumo medio del día de máximo consumo):</p>` + tablaHTML(['Hora'].concat([...Array(12).keys()].map((h) => `${h}–${h + 1}`)), [['c'].concat(d.curva.slice(0, 12).map((c) => fmt(c)))]) + tablaHTML(['Hora'].concat([...Array(12).keys()].map((h) => `${h + 12}–${h + 13}`)), [['c'].concat(d.curva.slice(12).map((c) => fmt(c)))]) : '';
    const intro = `<ul><li>Población actual: ${fmt(d.P0, 0)} habitantes, crecimiento geométrico de ${fmt(d.r, 1)} % anual; período de diseño: ${d.n} años.${d.flot ? ` En temporada alta llega una población flotante igual al ${d.flot} % de la residente.` : ''}</li>
      <li>Dotación neta: ${d.dn} L/hab·día; pérdidas técnicas: ${d.pp} %; k1 = 1,20${nivel === 3 ? '; el pico horario se obtiene de la curva horaria' : '; k2 = 1,50'} (población mayor de 12.500 habitantes).</li>
      <li>${nivel === 3 ? 'El tanque se dimensiona con la curva de masa del día de máximo consumo.' : `Volumen de regulación: ${d.reg} % del volumen consumido en el día de máximo consumo.`}</li>
      <li>Desinfección: ${nivel >= 2 ? `demanda de cloro ${fmt(d.dem, 1)} mg/L y cloro residual deseado ${fmt(d.res, 1)} mg/L` : `dosis de cloro de ${fmt(d.C, 1)} mg/L`}, aplicada al QMD, con hipoclorito de calcio comercial al ${d.pur} %.</li></ul>${curvaTxt}`;
    return { intro, items };
  }

  // ====================== Armado del examen ======================
  const NOMBRES = { 1: 'Nivel ×1 · Base (como el VB)', 2: 'Nivel ×2 · Doble de difícil', 3: 'Nivel ×3 · Triple de difícil' };
  function generar(nivel, semilla) {
    nivel = Number(nivel) || 1;
    const z = crearAzar(semilla * 7919 + nivel * 104729);
    const d1 = genD1(z, nivel);
    const c1 = genCaso1(z, nivel);
    const d2 = genD2(z, nivel, c1);
    const d3 = genD3(z, nivel);
    const d4 = genD4(z, nivel);
    const a5 = genD5(z, nivel);
    const d5 = itemsD5(z, nivel, a5);
    const qrio = c1.dcrit * 1000;
    const a6 = genD6(z, nivel, qrio);
    const critTxt = `${MESES[c1.icrit].toLowerCase()}, con el Q95: ${fmt(qrio, 1)} L/s`;
    const d6 = itemsD6(z, nivel, a6, critTxt);
    const extra = { 1: '', 2: ' Además, la zona es turística: en diciembre y enero la solicitud sube.', 3: ' La autoridad pregunta además qué caudal podría concederse con 85 % de garantía y qué pasaría con un acuerdo con los regantes.' }[nivel];
    const casos = [
      { id: 'C1', titulo: 'Caso 1. Una solicitud de captación en la Sierra Nevada', html: `<p>Una asociación de acueductos comunitarios de una zona periurbana de Santa Marta solicita una concesión de aguas para captar una quebrada afluente de un río de la vertiente norte de la Sierra Nevada y tratarla en una planta convencional. En lluvias fuertes llegan picos de sedimentos; en época seca el caudal baja y los regantes de aguas arriba aumentan su toma.${extra} La Mesa Académica de Reconocimiento Hídrico le pide revisar el sistema y emitir un concepto. Datos hipotéticos.</p>` },
      { id: 'C2', titulo: 'Caso 2. Ficha de reconocimiento del agua del Distrito', html: '<p>La Mesa prepara una ficha de inducción para personas que llegan a la gestión del agua en Santa Marta. Complétela con lo que conoce del territorio, sin consultar material.</p>' },
      { id: 'C3', titulo: 'Caso 3. Validación técnica: acuífero costero y sistema de abastecimiento', html: `<p>Ante el déficit de época seca del Caso 1, la empresa prestadora propone complementar la fuente superficial con pozos en el acuífero aluvial costero y ampliar el sistema para una cabecera en crecimiento. Datos hipotéticos.</p>` },
    ];
    const desafios = [
      { id: 'D1', caso: 'C1', titulo: 'Desafío 1. Auditoría del sistema propuesto', html: d1.intro, items: d1.items },
      { id: 'D2', caso: 'C1', titulo: 'Desafío 2. Caudal ambiental y concepto técnico', html: d2.intro, items: d2.items },
      { id: 'D3', caso: 'C2', titulo: 'Desafío 3. Cuerpos de agua del Distrito', html: d3.intro, items: d3.items },
      { id: 'D4', caso: 'C2', titulo: 'Desafío 4. Actores del agua en Santa Marta', html: d4.intro, items: d4.items },
      { id: 'D5', caso: 'C3', titulo: 'Desafío 5. Balance del acuífero costero e intrusión marina', html: d5.intro, items: d5.items },
      { id: 'D6', caso: 'C3', titulo: 'Desafío 6. Diseño y diagnóstico tecnológico del acueducto', html: d6.intro, items: d6.items },
    ];
    for (const ds of desafios) ds.puntos = r2(ds.items.reduce((a, it) => a + it.puntos, 0), 2);
    return { nivel, semilla, nombre: NOMBRES[nivel], casos, desafios, figuras: { tren: d1.bloques, mapa: d3.cuerpos }, datos: { c1, a5, a6 } };
  }

  // ====================== Calificación ======================
  function marcarRubrica(item, texto) {
    const t = normal(texto);
    return item.rubrica.map((r) => r.claves.every((grupo) => grupo.some((k) => t.includes(normal(k)))));
  }

  function calificar(item, resp, ctx = {}) {
    const max = item.puntos;
    const out = { max, pts: 0, estado: 'mal', detalle: '' };
    if (item.tipo === 'num') {
      const cs = candidatos(resp);
      const lim = Math.max(item.abs !== undefined ? item.abs : 0, (item.tol !== undefined ? item.tol : 0.02) * Math.abs(item.resp));
      const objetivos = [item.resp].concat(item.alternos || []);
      const ok = cs.some((c) => objetivos.some((o) => Math.abs(c - o) <= lim + 1e-9));
      out.pts = ok ? max : 0; out.estado = ok ? 'bien' : resp ? 'mal' : 'vacio';
      out.detalle = `Respuesta esperada: <b>${fmtResp(item.resp, item.unidad)} ${item.unidad || ''}</b>`;
    } else if (item.tipo === 'opc') {
      const ok = resp !== null && resp !== undefined && resp === item.correcta;
      out.pts = ok ? max : 0; out.estado = ok ? 'bien' : resp === null || resp === undefined ? 'vacio' : 'mal';
      out.detalle = `Correcta: <b>${item.opciones[item.correcta]}</b>`;
    } else if (item.tipo === 'multi') {
      const sel = new Set(resp || []), cor = new Set(item.correctas);
      let tp = 0, fp = 0;
      sel.forEach((i) => (cor.has(i) ? tp++ : fp++));
      const base = cor.size ? (tp - fp) / cor.size : (fp ? 0 : 1);
      out.pts = Math.max(0, Math.min(1, base)) * max;
      out.estado = out.pts >= max - 1e-9 ? 'bien' : out.pts > 0 ? 'parcial' : sel.size ? 'mal' : 'vacio';
      out.detalle = `Correctas: <b>${item.correctas.map((i) => item.opciones[i]).join(', ') || 'ninguna'}</b>`;
    } else if (item.tipo === 'tabla') {
      const filas = item.filas; let sum = 0;
      const marcas = filas.map((f, i) => f.resp.map((acept, j) => { const v = resp && resp[i] ? resp[i][j] : -1; return acept.includes(v); }));
      marcas.forEach((m) => { sum += m.reduce((a, ok, j) => a + (ok ? item.pesos[j] : 0), 0); });
      out.pts = (sum / filas.length) * max;
      out.marcas = marcas;
      out.estado = out.pts >= max - 1e-9 ? 'bien' : out.pts > 0 ? 'parcial' : 'mal';
    } else if (item.tipo === 'texto') {
      const auto = marcarRubrica(item, resp);
      const marcas = ctx.revision && ctx.revision.length === item.rubrica.length ? ctx.revision : auto;
      const tot = item.rubrica.reduce((a, r) => a + r.pts, 0);
      let frac = item.rubrica.reduce((a, r, i) => a + (marcas[i] ? r.pts : 0), 0) / tot;
      const n = palabras(resp);
      out.exceso = n > item.limite;
      if (out.exceso) frac *= 0.5;
      if (!n) frac = 0;
      out.pts = frac * max; out.auto = auto; out.marcas = marcas; out.palabras = n;
      out.estado = !n ? 'vacio' : out.pts >= max - 1e-9 ? 'bien' : out.pts > 0 ? 'parcial' : 'mal';
    } else if (item.tipo === 'auditoria') {
      const R = resp || { estados: {}, principio: {}, correccion: {}, faltantes: [] };
      const slots = item.errBloque.length + item.faltan.length || 1;
      const share = max / slots;
      let pts = 0; const encontrados = new Set(); const det = [];
      for (const e of item.errBloque) {
        let mejor = 0, codUsado = null;
        for (const cod of e.cods) {
          if (R.estados[cod] !== 'mal') continue;
          let s = 0.4;
          if (R.principio[cod] === e.principio) s += 0.3;
          if (R.correccion[cod] === e.correccion) s += 0.3;
          if (s > mejor) { mejor = s; codUsado = cod; }
          encontrados.add(cod);
        }
        pts += mejor * share;
        det.push({ cod: codUsado || e.cods[0], ok: mejor, nombre: e.nombre });
      }
      const candidatos2 = new Set(item.errBloque.flatMap((e) => e.cods));
      const neutros = new Set(item.neutros || []);
      const fps = Object.keys(R.estados).filter((c) => R.estados[c] === 'mal' && !candidatos2.has(c) && !neutros.has(c));
      pts -= fps.length * 0.5 * share;
      const correctasF = item.faltan.length ? item.faltan.map((f) => item.faltantesOpciones.indexOf(f.componente)) : [item.faltantesOpciones.indexOf('Ninguno')];
      const selF = new Set(R.faltantes || []);
      let fTp = 0, fFp = 0;
      selF.forEach((i) => (correctasF.includes(i) ? fTp++ : fFp++));
      if (item.faltan.length) pts += fTp * share;
      pts -= fFp * 0.5 * share;
      out.pts = Math.max(0, Math.min(max, pts));
      out.fps = fps; out.det = det; out.correctasF = correctasF;
      out.estado = out.pts >= max - 1e-9 ? 'bien' : out.pts > 0 ? 'parcial' : 'mal';
    } else if (item.tipo === 'prior') {
      const R = resp || {}; const aud = ctx.audResp || { estados: {} };
      let pts = 0; const w = { crit: 0.1, orden: 0.4, acep: 0.2, recom: 0.3 };
      if (R.criterio === item.criterioOk) pts += w.crit * max;
      if (R.recomendacion === item.recomOk) pts += w.recom * max;
      if (item.aceptables.includes(R.aceptable)) pts += w.acep * max;
      // Orden: pares de hallazgos verdaderos marcados por el estudiante.
      const marcados = item.errBloque.map((e) => { const cod = e.cods.find((c) => aud.estados[c] === 'mal'); return cod ? { cod, g: e.gravedad, rank: Number((R.orden || {})[cod]) } : null; }).filter(Boolean).filter((m) => m.rank > 0);
      let conc = 0, total = 0;
      for (let i = 0; i < marcados.length; i++) for (let j = i + 1; j < marcados.length; j++) {
        if (marcados[i].g === marcados[j].g) continue;
        total++;
        const a = marcados[i], b = marcados[j];
        if ((a.g > b.g && a.rank < b.rank) || (b.g > a.g && b.rank < a.rank)) conc++;
      }
      const fracOrden = total ? conc / total : 0;
      pts += w.orden * max * fracOrden;
      out.pts = pts; out.fracOrden = fracOrden; out.paresOrden = total;
      out.estado = out.pts >= max - 1e-9 ? 'bien' : out.pts > 0 ? 'parcial' : 'mal';
    }
    out.pts = r2(out.pts, 3);
    return out;
  }

  function calificarExamen(ex, respuestas, revisiones = {}) {
    const res = { total: 0, max: 0, desafios: [], items: {} };
    for (const ds of ex.desafios) {
      let s = 0;
      for (const it of ds.items) {
        const ctx = { revision: revisiones[it.id] };
        if (it.tipo === 'prior') ctx.audResp = respuestas[it.ref];
        const c = calificar(it, respuestas[it.id], ctx);
        res.items[it.id] = c; s += c.pts;
      }
      res.desafios.push({ id: ds.id, titulo: ds.titulo, pts: r2(s, 2), max: ds.puntos });
      res.total += s; res.max += ds.puntos;
    }
    res.total = r2(res.total, 2); res.max = r2(res.max, 2);
    return res;
  }

  // Respuestas correctas (para la autoprueba y para "ver solución").
  function respuestasCorrectas(ex) {
    const R = {};
    for (const ds of ex.desafios) for (const it of ds.items) {
      if (it.tipo === 'num') R[it.id] = String(it.resp).replace('.', ',');
      else if (it.tipo === 'opc') R[it.id] = it.correcta;
      else if (it.tipo === 'multi') R[it.id] = it.correctas.slice();
      else if (it.tipo === 'tabla') R[it.id] = it.filas.map((f) => f.resp.map((a) => a[0]));
      else if (it.tipo === 'texto') R[it.id] = it.modelo;
      else if (it.tipo === 'auditoria') {
        const estados = {}, principio = {}, correccion = {};
        it.bloques.forEach((b) => (estados[b.cod] = 'ok'));
        it.errBloque.forEach((e) => { estados[e.cods[0]] = 'mal'; principio[e.cods[0]] = e.principio; correccion[e.cods[0]] = e.correccion; });
        const faltantes = it.faltan.length ? it.faltan.map((f) => it.faltantesOpciones.indexOf(f.componente)) : [it.faltantesOpciones.indexOf('Ninguno')];
        R[it.id] = { estados, principio, correccion, faltantes };
      } else if (it.tipo === 'prior') {
        const orden = {};
        it.errBloque.slice().sort((a, b) => b.gravedad - a.gravedad).forEach((e, i) => (orden[e.cods[0]] = i + 1));
        R[it.id] = { criterio: it.criterioOk, recomendacion: it.recomOk, aceptable: it.aceptables[0], orden };
      }
    }
    return R;
  }

  ICAT.examen = { generar, calificar, calificarExamen, respuestasCorrectas, marcarRubrica, candidatos, fmt, palabras, normal, rangos, MESES };
})(typeof window !== 'undefined' ? window : globalThis);
