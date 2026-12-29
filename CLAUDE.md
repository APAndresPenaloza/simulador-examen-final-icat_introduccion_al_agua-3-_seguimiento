# Simulador del Examen Final Integrador de ICAT

Simulador del Examen Final Integrador de Introducción a las Ciencias del Agua y a la Tecnología (ICAT), de
Andrés en la USM. Andrés no es programador: explícale los cambios en español y sin jerga.

- Antes de cambiar algo, lee `.specify/memory/constitution.md` y `specs/001-examen-final-icat/plan.md`. Los
  comportamientos nuevos pasan por Spec Kit (`/speckit-specify` y las que siguen), en su propia carpeta de
  `specs/`.
- `npm test` arma y califica 900 exámenes, y los presenta en un navegador. Debe pasar antes de subir a
  `main`, porque subir a `main` publica.
- Cada requisito `FR-xxx` de la especificación tiene al menos una prueba que lo nombra.
- Un cambio en un desafío DEBE conservar sus puntos: D1 15, D2 20, D3 15, D4 10, D5 20 y D6 20.
- El repositorio es público: no subas preguntas ni material de un profesor sin preguntarle a Andrés.

| Dónde | Qué hay |
| --- | --- |
| `js/examen.js` | Genera y califica |
| `js/banco.js` | Contenidos fijos |
| `js/figuras.js` | Los dibujos |
| `js/app.js` | La página |
| `pruebas/prueba.js` | Cientos de exámenes por nivel |
| `pruebas/especificacion.test.js`, `pruebas/navegador.test.js` | Una prueba por requisito |
