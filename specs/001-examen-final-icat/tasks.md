# Tasks: Simulador del Examen Final Integrador de ICAT

**Input**: Design documents from `/specs/001-examen-final-icat/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: la constitución pide una prueba por requisito.

El simulador ya estaba publicado. Estas tareas comprueban cada requisito contra lo que hay, agregan las
pruebas que faltaban y corrigen lo que no cumplía.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (otros archivos, sin depender de tareas abiertas)
- **[Story]**: historia de spec.md a la que pertenece

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Instalar Spec Kit 1.5.1 en `.specify/` y `.claude/skills/`
- [x] T002 Escribir las reglas del proyecto en `.specify/memory/constitution.md`
- [x] T003 [P] Dar una sola orden para todas las pruebas, `npm test`, en `package.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T004 Exigir una prueba por requisito en `pruebas/especificacion.test.js`
- [x] T005 Abrir el sitio en un navegador de prueba desde `pruebas/navegador.test.js`

---

## Phase 3: User Story 1 - Medirme antes del examen final (Priority: P1)

**Independent Test**: presentar un examen completo y otro en blanco.

- [x] T006 [US1] Correr `pruebas/prueba.js` con cada cambio y probar la estructura y la semilla en
  `pruebas/especificacion.test.js` (FR-001, FR-002, FR-004)
- [x] T007 [P] [US1] Probar las reglas de calificación en `pruebas/especificacion.test.js` (FR-005, FR-006,
  FR-007)
- [x] T008 [P] [US1] Adelantar el reloj hasta que se entregue solo en `pruebas/navegador.test.js` (FR-008)

---

## Phase 4: User Story 2 - Prepararme para uno más difícil (Priority: P1)

**Independent Test**: comparar el mismo desafío en los tres niveles.

- [x] T009 [US2] Contar los errores del tren y las preguntas de cada nivel en
  `pruebas/especificacion.test.js` (FR-003)

---

## Phase 5: User Story 3 - Aprender paso a paso (Priority: P1)

**Independent Test**: comprobar una pregunta equivocada y leer su solución.

- [x] T010 [US3] Probar el modo práctica en `pruebas/navegador.test.js` (FR-009)

---

## Phase 6: User Story 4 - Seguir donde iba, en cualquier equipo (Priority: P2)

**Independent Test**: responder una pregunta, cerrar la página y continuar.

- [x] T011 [US4] Cerrar y retomar un examen, y medir el ancho en un celular, en `pruebas/navegador.test.js`
  (FR-010, FR-013)
- [x] T012 [P] [US4] Probar la copia sin conexión y que no se envíen datos en
  `pruebas/especificacion.test.js` (FR-011, FR-012)

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T013 [P] Explicar en `README.md` y `CLAUDE.md` cómo se trabaja con Spec Kit

---

## Dependencies & Execution Order

- Las fases 1 y 2 van antes que las historias.
- Las historias no dependen entre sí.

## Implementation Strategy

Primero las historias P1. Un comportamiento nuevo no se agrega aquí: va en su propia carpeta de `specs/`.
