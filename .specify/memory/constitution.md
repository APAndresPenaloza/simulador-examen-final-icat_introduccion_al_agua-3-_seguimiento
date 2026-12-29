# Simulador del Examen Final Integrador de ICAT Constitution

## Core Principles

### I. El examen es justo y se puede repetir (NO NEGOCIABLE)

- Todo examen suma 100 puntos: con las respuestas correctas da 100 y en blanco, 0.
- Una semilla siempre arma el mismo examen.
- Las respuestas modelo DEBEN cumplir su propia rúbrica y su límite de palabras.

Razón: si el simulador se equivoca al calificar, el estudiante estudia lo que no era.

### II. Se parece al examen de verdad, y no finge serlo

- Conserva la estructura de la versión VB: seis desafíos con sus mismos puntos.
- Los casos son hipotéticos y se dice. Los datos del Distrito (fuentes, plantas y entidades) salen de
  fuentes públicas.
- NUNCA se presenta como el examen del profesor, que puede plantear otras preguntas.

### III. Lo del estudiante es del estudiante

- Las respuestas y las notas se guardan solo en su navegador. NUNCA se envían.
- Cerrar la página NUNCA borra un examen a medias.

### IV. Se abre y funciona

- Abre con doble clic en `index.html`, sin instalar ni conectarse, y NUNCA pide nada a otros sitios.
- Funciona igual en un celular.

## Restricciones técnicas

- HTML, CSS y JavaScript sin compilar ni bibliotecas.
- El generador y el calificador (`js/examen.js`) no tocan la página. Los contenidos fijos están en
  `js/banco.js`.
- Las figuras del tren y del mapa son dibujos hechos en código, en `js/figuras.js`.

## Flujo de desarrollo

- Un comportamiento nuevo pasa por `/speckit-specify`, `/speckit-plan`, `/speckit-tasks` y
  `/speckit-implement`, en ese orden, en una carpeta nueva de `specs/`.
- Corregir un error no necesita otra especificación: se corrige lo que esté mal, el código o el requisito, y
  se agrega la prueba que lo habría detectado.
- Cada requisito `FR-xxx` DEBE tener al menos una prueba que lo nombre.
- `npm test` DEBE pasar antes de subir a `main`, porque subir a `main` publica la página.
- Los títulos de las plantillas de Spec Kit se dejan en inglés para que sus comandos los reconozcan.

## Governance

- Esta constitución manda sobre cualquier otro documento del repositorio.
- Las enmiendas las aprueba Andrés y se registran subiendo la versión: MAYOR si se quita o redefine un
  principio, MENOR si se agrega uno, PARCHE si solo se aclara el texto.
- Todo plan incluye la sección "Constitution Check" y explica cualquier excepción.

**Version**: 1.0.0 | **Ratified**: 2026-12-29 | **Last Amended**: 2026-12-29
