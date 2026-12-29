# Feature Specification: Simulador del Examen Final Integrador de ICAT

**Feature Branch**: `001-examen-final-icat`

**Created**: 2026-12-29

**Status**: Publicado

**Input**: User description: "actualiza todos los repositorios que hemos creado usando spec kit github […]
para que suba todo nuevamente sin que sea vide code". El simulador ya estaba publicado. Esta especificación
recoge lo que hace hoy, tomado de su código, su README y sus pruebas, y es el punto de partida de cualquier
cambio.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Medirme antes del examen final (Priority: P1)

Elijo un nivel, presento los seis desafíos con tiempo y veo mi puntaje sobre 100 y mi nota sobre 5.

**Why this priority**: es para lo que existe el simulador.

**Independent Test**: presentar un examen completo y otro en blanco.

**Acceptance Scenarios**:

1. **Given** el nivel ×1, **When** empiezo, **Then** encuentro los seis desafíos con los puntos de la
   versión VB.
2. **Given** la misma semilla en dos equipos, **When** empezamos, **Then** el examen es el mismo.
3. **Given** que se acaba el tiempo, **When** llega a cero, **Then** se entrega y se califica solo.

---

### User Story 2 - Prepararme para uno más difícil (Priority: P1)

Subo a los niveles ×2 y ×3, con más errores en el tren, más criterios de caudal ambiental y balances de
varios años.

**Why this priority**: el examen de verdad puede ser más difícil que la versión conocida.

**Independent Test**: comparar el mismo desafío en los tres niveles.

**Acceptance Scenarios**:

1. **Given** los tres niveles, **When** los comparo, **Then** cada uno trae más errores en el tren y más por
   resolver.
2. **Given** el nivel ×3, **When** respondo bien todo, **Then** el puntaje es 100.

---

### User Story 3 - Aprender paso a paso (Priority: P1)

En práctica compruebo cada pregunta y leo la solución. En las abiertas comparo lo que escribí con la
respuesta modelo.

**Why this priority**: la nota sola no enseña a resolver el siguiente.

**Independent Test**: comprobar una pregunta equivocada y leer su solución.

**Acceptance Scenarios**:

1. **Given** el modo práctica, **When** compruebo una pregunta, **Then** veo la corrección y la solución, y
   esa respuesta queda fija.
2. **Given** una respuesta abierta, **When** la comparo con el modelo, **Then** ajusto la rúbrica y el
   puntaje cambia.

---

### User Story 4 - Seguir donde iba, en cualquier equipo (Priority: P2)

Lo uso en el celular o sin internet, y si se cierra la página continúo el examen.

**Why this priority**: el examen dura dos horas y no siempre se termina de una vez.

**Independent Test**: responder una pregunta, cerrar la página y continuar.

**Acceptance Scenarios**:

1. **Given** un examen a medias, **When** vuelvo a entrar, **Then** lo continúo con mis respuestas.
2. **Given** un celular, **When** lo recorro, **Then** nada se sale de la pantalla.
3. **Given** una copia descargada, **When** abro `index.html` sin conexión, **Then** funciona completo.

### Edge Cases

- Marcar todo como inconsistente en el tren para no dejar pasar ningún error: cada bloque correcto mal
  marcado descuenta (FR-006).
- Escribir "12.500" o "12500": se entiende igual (FR-005).
- Pasarse del límite de palabras: la respuesta vale la mitad (FR-007).
- El navegador no deja guardar: el examen funciona, pero no se recupera al cerrar.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El examen DEBE tener seis desafíos de 15, 20, 15, 10, 20 y 20 puntos, como la versión VB.
- **FR-002**: La misma semilla DEBE armar el mismo examen, y otra semilla, uno distinto.
- **FR-003**: El tren DEBE traer 4 errores en el nivel ×1, 5 en el ×2 y 6 o 7 en el ×3, y cada nivel DEBE
  tener más preguntas que el anterior.
- **FR-004**: Con las respuestas correctas el examen DEBE dar 100 puntos y en blanco, 0.
- **FR-005**: Las respuestas numéricas DEBEN aceptar coma o punto y separador de miles, con un margen de 2 %
  si la pregunta no dice otro.
- **FR-006**: En selección múltiple y en la auditoría del tren, lo marcado de más DEBE descontar.
- **FR-007**: Pasarse del límite de palabras DEBE reducir la respuesta abierta a la mitad.
- **FR-008**: En modo examen, el simulador DEBE entregar y calificar solo al acabarse el tiempo.
- **FR-009**: En modo práctica, comprobar una pregunta DEBE corregirla, mostrar la solución y dejar fija la
  respuesta.
- **FR-010**: Un examen a medias DEBE poder continuarse, con sus respuestas, después de cerrar la página.
- **FR-011**: El simulador DEBE abrir desde una copia descargada y NO DEBE pedir nada a otros sitios.
- **FR-012**: Las respuestas y el historial NUNCA DEBEN salir del navegador del estudiante.
- **FR-013**: En un celular, ninguna pantalla DEBE salirse del ancho.

### Key Entities

- **Desafío**: uno de los seis bloques del examen, con sus preguntas y sus puntos.
- **Tren del sistema**: los bloques del acueducto propuesto, con los errores que hay que encontrar.
- **Semilla**: el número del que sale todo el examen: datos, errores y orden de las opciones.
- **Rúbrica**: los criterios de una respuesta abierta y las ideas que busca cada uno.
- **Intento**: las respuestas, el modo, el tiempo y si ya se entregó.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100 % de 900 exámenes (300 por nivel) da 100 con las respuestas correctas y 0 en blanco.
- **SC-002**: Todas las respuestas modelo cumplen su rúbrica y su límite de palabras.
- **SC-003**: Cerrar la página no pierde ninguna respuesta ya escrita.
- **SC-004**: Ninguna pantalla se sale de un ancho de 390 puntos.

## Assumptions

- El examen de cada profesor puede ser distinto y más difícil que la versión VB. Por eso existen los niveles
  ×2 y ×3.
- Los seis desafíos son auditoría del tren, caudal ambiental, cuerpos de agua, actores, balance del acuífero
  costero y diseño del acueducto.
- La rúbrica detecta ideas por palabras; el estudiante la ajusta con la respuesta modelo.
- Quedan por fuera las cuentas, las notas en línea y cualquier servidor.
