/* Banco de contenidos fijos del simulador (ICAT · USM).
   Hechos del Caso 2 verificados con ESSMAR (2021), Findeter (2024), DNP/MinVivienda (2024)
   y Alcaldía de Santa Marta (2024). */
(function (G) {
  'use strict';
  const ICAT = (G.ICAT = G.ICAT || {});

  // ---------------- Desafío 1: auditoría ----------------
  // Bloques del tren correcto (clave → texto).
  const BLOQUES = {
    cap: 'Captación (bocatoma lateral)',
    des: 'Desarenador',
    adu: 'Aducción',
    cof: 'Coagulación y floculación',
    sed: 'Sedimentación',
    lod: 'Lodos a lechos de secado y disposición autorizada',
    fil: 'Filtración rápida',
    dsf: 'Desinfección con cloro',
    tan: 'Tanque de almacenamiento',
    red: 'Red de distribución',
    usu: 'Usuarios',
    alc: 'Alcantarillado sanitario',
    ptar: 'Planta de tratamiento de aguas residuales',
    dsc: 'Descarga a la quebrada, aguas abajo de la captación',
  };

  const PRINCIPIOS = {
    fuente: 'Protección de la fuente: toda descarga debe quedar aguas abajo de la captación (riesgo de contaminación fecal).',
    cloro: 'La turbiedad protege a los microorganismos y consume cloro: se desinfecta agua ya clarificada y se deja cloro residual.',
    coloides: 'Los coloides no sedimentan sin coagulación-floculación; los flóculos sí sedimentan por gravedad (ley de Stokes).',
    filtro: 'La filtración rápida solo pule la turbiedad remanente: sin sedimentación previa el lecho se colmata.',
    lodos: 'Verter lodos a la fuente devuelve sólidos, coagulante y patógenos concentrados hacia la captación.',
    regulacion: 'El tanque regula la diferencia entre el QMD que entrega la planta y el QMH que pide la red, y guarda reserva.',
    arena: 'La arena desgasta equipos y colmata procesos: se retira al inicio, cerca de la captación.',
    qmh: 'La red de distribución debe atender el caudal máximo horario (QMH).',
    qmdcap: 'La captación de fuente superficial se diseña con el QMD (hasta 2·QMD), no con el caudal medio.',
    potable: 'Toda el agua que llega a los usuarios debe ser potable: no se permite el paso de agua cruda a la red.',
    contacto: 'El cloro necesita tiempo de contacto (concentración × tiempo) antes de llegar al primer usuario.',
    saneamiento: 'Las aguas residuales deben tratarse antes de verterse a un cuerpo de agua.',
    // distractores
    darcy: 'Ley de Darcy: el caudal subterráneo es proporcional al gradiente hidráulico.',
    bernoulli: 'Conservación de la energía en tuberías (Bernoulli).',
    arquimedes: 'Principio de Arquímedes: empuje sobre cuerpos sumergidos.',
    ghyben: 'Relación de Ghyben-Herzberg entre agua dulce y agua salada.',
  };

  const CORRECCIONES = {
    fuente: 'Reubicar la descarga aguas abajo de la captación, con permiso de vertimientos.',
    cloro: 'Mover la desinfección al final del tren, después de la filtración.',
    coloides: 'Ordenar: coagulación-floculación → sedimentación → filtración.',
    filtro: 'Sedimentar antes de filtrar.',
    lodos: 'Tratar los lodos (espesado y lechos de secado) y disponerlos en sitio autorizado.',
    regulacion: 'Agregar un tanque de almacenamiento después de la desinfección.',
    arena: 'Ubicar el desarenador al inicio, junto a la captación.',
    qmh: 'Diseñar la red con el QMH.',
    qmdcap: 'Diseñar la captación con el QMD (hasta 2·QMD en fuente superficial).',
    potable: 'Eliminar el bypass: en crecientes suspender la captación y usar la reserva del tanque.',
    contacto: 'Aplicar el cloro antes del tanque para garantizar el tiempo de contacto.',
    saneamiento: 'Construir la PTAR antes de la descarga.',
    // distractores
    bombeo: 'Instalar una estación de bombeo en la aducción.',
    ampliar: 'Ampliar el diámetro de la red de distribución.',
    pozos: 'Perforar pozos junto a la playa.',
    nada: 'No requiere cambios.',
  };

  // Errores que el generador puede inyectar.
  // tipo 'bloque': el error queda en un bloque marcable; tipo 'falta': falta un componente.
  const ERRORES = {
    dsc_arriba: { tipo: 'bloque', bloque: 'dsc', texto: 'Descarga a la quebrada, aguas arriba de la captación', principio: 'fuente', correccion: 'fuente', gravedad: 10, salud: true, nombre: 'descarga de la PTAR aguas arriba de la captación' },
    bypass: { tipo: 'bloque', bloque: 'byp', texto: 'Bypass: en crecientes el agua cruda pasa directo a la red', principio: 'potable', correccion: 'potable', gravedad: 9.5, salud: true, nombre: 'bypass de agua cruda hacia la red' },
    dsf_antes: { tipo: 'bloque', bloque: 'dsf', principio: 'cloro', correccion: 'cloro', gravedad: 9, salud: true, nombre: 'desinfección antes de clarificar' },
    contacto: { tipo: 'bloque', bloque: 'dsf', texto: 'Desinfección con cloro, aplicada a la entrada de la red (sin tiempo de contacto)', principio: 'contacto', correccion: 'contacto', gravedad: 8, salud: true, nombre: 'cloro sin tiempo de contacto' },
    lodos_arriba: { tipo: 'bloque', bloque: 'lod', texto: 'Lodos vertidos a la quebrada, aguas arriba de la captación', principio: 'lodos', correccion: 'lodos', gravedad: 7.5, salud: true, nombre: 'lodos vertidos aguas arriba' },
    sed_antes_cof: { tipo: 'bloque', bloque: 'sed', alt: ['cof'], principio: 'coloides', correccion: 'coloides', gravedad: 7, salud: false, nombre: 'sedimentación antes de la coagulación' },
    fil_antes_sed: { tipo: 'bloque', bloque: 'fil', alt: ['sed'], principio: 'filtro', correccion: 'filtro', gravedad: 6.5, salud: false, nombre: 'filtración antes de la sedimentación' },
    des_despues: { tipo: 'bloque', bloque: 'des', principio: 'arena', correccion: 'arena', gravedad: 6, salud: false, nombre: 'desarenador al final del tratamiento' },
    red_qmd: { tipo: 'bloque', bloque: 'red', texto: 'Red de distribución (diseñada con el QMD)', principio: 'qmh', correccion: 'qmh', gravedad: 4, salud: false, nombre: 'red diseñada con el QMD' },
    cap_qmd: { tipo: 'bloque', bloque: 'cap', texto: 'Captación (bocatoma lateral, diseñada con el caudal medio diario)', principio: 'qmdcap', correccion: 'qmdcap', gravedad: 3.5, salud: false, nombre: 'captación diseñada con el caudal medio' },
    sin_tanque: { tipo: 'falta', componente: 'Tanque de almacenamiento', principio: 'regulacion', gravedad: 5, salud: false, nombre: 'falta el tanque' },
    sin_ptar: { tipo: 'falta', componente: 'Planta de tratamiento de aguas residuales', principio: 'saneamiento', gravedad: 8.5, salud: true, nombre: 'falta la PTAR' },
    sin_dsf: { tipo: 'falta', componente: 'Desinfección', principio: 'cloro', gravedad: 9.5, salud: true, nombre: 'falta la desinfección' },
  };

  // Elementos que parecen incompletos pero son aceptables.
  const ACEPTABLES = {
    adu: { bloque: 'adu', texto: 'Aducción por gravedad (sin estación de bombeo)', razon: 'En una quebrada de montaña la diferencia de nivel permite conducir por gravedad: es más confiable y económico.' },
    des: { bloque: 'des', texto: 'Desarenador junto a la bocatoma, antes de la aducción', razon: 'Retirar la arena cerca de la captación protege la aducción en los picos de sedimentos.' },
    cap: { bloque: 'cap', texto: 'Captación (bocatoma lateral, sin presa)', razon: 'En quebradas con cauce estable una bocatoma lateral es suficiente y de menor impacto.' },
    tac: { bloque: 'tac', texto: 'Tanque de agua cruda antes de la planta (reserva para crecientes)', razon: 'Permite suspender la captación en crecientes muy turbias sin interrumpir la planta.' },
    rec: { bloque: 'rec', texto: 'Agua de lavado de filtros recirculada a la entrada de la planta', razon: 'Es una práctica aceptada si el agua se recircula a la cabecera y vuelve a tratarse.' },
  };

  const COMPONENTES_FALTANTES = ['Tanque de almacenamiento', 'Planta de tratamiento de aguas residuales', 'Desinfección', 'Desarenador', 'Ninguno'];

  // ---------------- Desafío 3: cuerpos de agua ----------------
  // pos: posición a lo largo de la costa (0 = suroeste, 1 = noreste).
  const SITUACIONES = ['Fuente actual', 'Actual, con ampliación propuesta', 'Propuesta como nueva fuente', 'Ni actual ni propuesta'];
  const CUERPOS = [
    { id: 'cgsm', nombre: 'Ciénaga Grande de Santa Marta', tipo: 'Humedal', sit: 3, pos: 0.02, nota: 'Complejo lagunar costero más grande del país, al suroeste; no abastece al acueducto.' },
    { id: 'cordoba', nombre: 'Río Córdoba', tipo: 'Río', sit: 2, pos: 0.10, nota: 'Planteado con el Toribio como nueva fuente en estudios de 2014 a 2018 (en Ciénaga); el Distrito luego escogió Guachaca y Buritaca.' },
    { id: 'toribio', nombre: 'Río Toribio', tipo: 'Río', sit: 2, pos: 0.17, nota: 'Planteado con el Córdoba como nueva fuente en estudios de 2014 a 2018; luego se escogió la alternativa Guachaca–Buritaca.' },
    { id: 'dulcino', nombre: 'Lagos del Dulcino', tipo: 'Humedal', sit: 3, pos: 0.24, nota: 'Humedal costero del corredor sur, entre Pozos Colorados y Bello Horizonte; no es fuente.' },
    { id: 'gaira', nombre: 'Río Gaira', tipo: 'Río', sit: 0, pos: 0.30, nota: 'Fuente actual: abastece la planta El Roble.' },
    { id: 'manzanares', nombre: 'Río Manzanares', tipo: 'Río', sit: 0, pos: 0.38, nota: 'Fuente actual: llega a la planta de Mamatoco con el Piedras; en estiaje aporta sobre todo recarga al acuífero.' },
    { id: 'piedras', nombre: 'Río Piedras', tipo: 'Río', sit: 1, pos: 0.55, nota: 'Fuente actual del norte de la ciudad (planta de Mamatoco); el sistema El Curval lo amplía junto con Guachaca y Buritaca.' },
    { id: 'mendihuaca', nombre: 'Río Mendihuaca', tipo: 'Río', sit: 3, pos: 0.63, nota: 'No es fuente actual ni hace parte de la propuesta.' },
    { id: 'guachaca', nombre: 'Río Guachaca', tipo: 'Río', sit: 2, pos: 0.71, nota: 'Nueva fuente propuesta: sistema El Curval.' },
    { id: 'buritaca', nombre: 'Río Buritaca', tipo: 'Río', sit: 2, pos: 0.80, nota: 'Nueva fuente propuesta del sistema El Curval, como apoyo en los meses secos.' },
    { id: 'dondiego', nombre: 'Río Don Diego', tipo: 'Río', sit: 3, pos: 0.88, nota: 'Estudiado como alternativa en 2014, pero no está en la propuesta actual.' },
    { id: 'palomino', nombre: 'Río Palomino', tipo: 'Río', sit: 3, pos: 0.96, nota: 'Marca el límite con La Guajira; no es fuente del acueducto.' },
  ];
  const PLANTAS = { gaira: 'El Roble', manzanares: 'Mamatoco', piedras: 'Mamatoco', guachaca: 'El Curval (propuesta)', buritaca: 'El Curval (propuesta)' };

  // ---------------- Desafío 4: actores ----------------
  const NIVELES = ['Nacional', 'Regional', 'Distrital', 'Prestador', 'Control'];
  const ENTIDADES = [
    { id: 'corpamag', n: 'CORPAMAG', niveles: ['Regional'], fun: 'Otorga la concesión de aguas y el permiso de vertimientos en suelo rural' },
    { id: 'dadsa', n: 'DADSA', niveles: ['Distrital'], fun: 'Es la autoridad ambiental dentro del perímetro urbano del Distrito' },
    { id: 'mininterior', n: 'Ministerio del Interior (Autoridad Nacional de Consulta Previa)', niveles: ['Nacional'], fun: 'Determina si procede la consulta previa con los pueblos indígenas' },
    { id: 'salud', n: 'Secretaría de Salud Distrital', niveles: ['Distrital', 'Control'], fun: 'Emite la autorización sanitaria de la fuente y vigila la calidad del agua (IRCA)' },
    { id: 'super', n: 'Superintendencia de Servicios Públicos Domiciliarios', niveles: ['Control', 'Nacional'], fun: 'Vigila y controla al prestador: calidad, continuidad y reportes' },
    { id: 'essmar', n: 'ESSMAR E.S.P.', niveles: ['Prestador'], fun: 'Opera el acueducto y el alcantarillado urbanos del Distrito' },
    { id: 'minambiente', n: 'Ministerio de Ambiente y Desarrollo Sostenible', niveles: ['Nacional'], fun: 'Expide la política y las normas ambientales del recurso hídrico' },
    { id: 'minvivienda', n: 'Ministerio de Vivienda, Ciudad y Territorio', niveles: ['Nacional'], fun: 'Expide el reglamento técnico del sector (Resolución 0330 de 2017)' },
    { id: 'parques', n: 'Parques Nacionales Naturales', niveles: ['Nacional'], fun: 'Administra las áreas protegidas, como el PNN Sierra Nevada de Santa Marta' },
    { id: 'ideam', n: 'IDEAM', niveles: ['Nacional'], fun: 'Produce la información hidrometeorológica oficial' },
  ];
  const POSICIONES = ['Apoyaría', 'Condicionaría', 'Rechazaría'];
  const ACTORES = [
    { id: 'barrios', n: 'Habitantes de los barrios que se abastecerían', interes: 'Tener agua potable continua, sin depender de carrotanques', pos: ['Apoyaría'] },
    { id: 'regantes', n: 'Regantes aguas arriba', interes: 'Conservar su toma en estiaje, cuando más agua necesitan', pos: ['Rechazaría', 'Condicionaría'] },
    { id: 'indigenas', n: 'Pueblos indígenas de la Sierra Nevada (Kogui, Arhuaco, Wiwa y Kankuamo)', interes: 'Proteger el agua, los sitios sagrados y el territorio ancestral', pos: ['Condicionaría', 'Rechazaría'] },
    { id: 'pescadores', n: 'Pescadores y comunidad del estuario aguas abajo', interes: 'Que llegue caudal suficiente a la desembocadura para la pesca y el manglar', pos: ['Condicionaría', 'Rechazaría'] },
    { id: 'hoteles', n: 'Hoteles y comercio turístico', interes: 'Más agua disponible en temporada alta', pos: ['Apoyaría'] },
    { id: 'ong', n: 'Organización ambiental local', interes: 'Que se respete el caudal ambiental de la quebrada', pos: ['Condicionaría'] },
  ];

  // ---------------- Desafío 6: tratamiento ----------------
  const PROCESOS = [
    { n: 'Desarenador', logra: 'Retira arena y partículas gruesas por sedimentación por gravedad', unt: 'No', ce: 'No' },
    { n: 'Coagulación y floculación', logra: 'Neutraliza la carga de los coloides y los une en flóculos', unt: 'Sí', ce: 'No' },
    { n: 'Sedimentación', logra: 'Separa por gravedad los flóculos formados', unt: 'Sí', ce: 'No' },
    { n: 'Filtración rápida', logra: 'Retiene en un lecho granular los flóculos y partículas finas restantes', unt: 'Sí', ce: 'No' },
    { n: 'Desinfección con cloro', logra: 'Inactiva microorganismos por oxidación y deja cloro residual', unt: 'No', ce: 'No' },
  ];

  const FORMULARIO = [
    'Q (m³/s) = V (m³) ÷ t (s) · 1 m³/s = 1.000 L/s = 86.400 m³/día · 1 año = 31.536.000 s · 1 mm = 1 L/m² = 1.000 m³/km²',
    'Disponibilidad = Q río − Q ambiental − usos aguas arriba · Q necesario en el río = Q ambiental + usos aguas arriba + solicitud',
    'Horas = V (m³) ÷ Q (m³/s) ÷ 3.600 · Volumen = Q × 86.400 × días · Interpolación lineal: y = y₁ + (x − x₁)(y₂ − y₁) ÷ (x₂ − x₁)',
    'Balance de un acuífero: Entradas − Salidas = ΔVsub · ΔVsub = A · Δh · Sy · Ghyben-Herzberg: z ≈ 40 · hf',
    'Población: Pf = P₀ · (1 + r)ⁿ · d bruta = d neta ÷ (1 − %p) · Qmd = Población · d bruta ÷ 86.400 · QMD = k1 · Qmd · QMH = k2 · QMD',
    'Masa de cloro (kg/día) = C (mg/L) × Q (L/s) × 86.400 ÷ 1.000.000 · Mezcla: C = f · C₁ + (1 − f) · C₂',
  ];

  ICAT.banco = { BLOQUES, PRINCIPIOS, CORRECCIONES, ERRORES, ACEPTABLES, COMPONENTES_FALTANTES, SITUACIONES, CUERPOS, PLANTAS, NIVELES, ENTIDADES, POSICIONES, ACTORES, PROCESOS, FORMULARIO };
})(typeof window !== 'undefined' ? window : globalThis);
