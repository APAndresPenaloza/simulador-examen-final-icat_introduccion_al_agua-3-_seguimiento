# Simulador del Examen Final Integrador · ICAT

Simulacros del Examen Final Integrador de **Introducción a las Ciencias del Agua y a la Tecnología (ICAT)**, con la estructura de la versión VB, en tres niveles de dificultad y con calificación automática.

**Abrir el simulador:** https://apandrespenaloza.github.io/simulador-examen-final-icat_introduccion_al_agua-3-_seguimiento/

## Niveles

| Nivel | Qué cambia |
|---|---|
| ×1 · Base | Misma estructura y dificultad de la versión VB: seis desafíos, 100 puntos. |
| ×2 · Doble | Interpolación en la curva de duración, criterio de Tennant, temporada turística, déficit por meses y recorte de los regantes; retorno de riego e intrusión que avanza año a año; población flotante, reducción de pérdidas, cloro = demanda + residual y mezcla de aguas; cinco errores en el tren. |
| ×3 · Triple | Tres criterios de caudal ambiental (25 %, Q95 y Q75), garantía del 85 % y acuerdo con regantes; recarga gestionada, horas de bombeo y recuperación del acuífero en dos años; curva horaria con curva de masa y horizonte de la planta; seis o siete errores en el tren y entidades por escenario. |

Cada **semilla** genera un examen distinto (datos, errores del tren, letras del mapa, orden de las opciones). Con la misma semilla se repite el mismo examen.

## Modos

- **Examen:** cronometrado (90, 120 o 180 minutos, o sin límite). Se califica todo al entregar; si se acaba el tiempo, se entrega solo.
- **Práctica:** cada pregunta tiene un botón «Comprobar» que muestra la corrección y la solución paso a paso. Al comprobar, esa respuesta queda fija.

## Cómo califica

- D1 15, D2 20, D3 15, D4 10, D5 20 y D6 20 puntos. Nota de 0 a 5 = puntaje ÷ 20.
- Respuestas numéricas con margen de ±2 % (o el que indique la pregunta). Acepta coma o punto decimal y punto de miles.
- Selección múltiple y auditoría del tren: las marcas incorrectas descuentan.
- Respuestas abiertas: rúbrica por criterios. El simulador propone las casillas según las ideas que detecta y el estudiante las ajusta con la respuesta modelo. Pasar el límite de palabras reduce el puntaje a la mitad.
- Las respuestas en curso y el historial se guardan solo en el navegador (localStorage).

## Uso local

Basta con abrir `index.html` en el navegador. No necesita instalación ni conexión.

## Estructura

```
index.html        página
css/estilos.css   estilos
js/banco.js       contenidos fijos (tren, principios, cuerpos de agua, entidades, actores, procesos)
js/examen.js      generador de exámenes por nivel y calificador
js/figuras.js     figuras SVG (tren del sistema y esquema de cuerpos de agua)
js/app.js         interfaz: inicio, examen, práctica, resultados e historial
pruebas/prueba.js pruebas del motor
```

## Pruebas

```bash
node pruebas/prueba.js 300
```

Genera 300 exámenes por nivel y verifica que las respuestas correctas sumen 100, que un examen vacío sume 0, que cada desafío tenga sus puntos y que las respuestas modelo cumplan la rúbrica y el límite de palabras.

En el navegador, `index.html?autotest=1&nivel=3&semilla=5` llena las respuestas correctas desde la página, entrega y deja el resultado en el título (`AUTOTEST 100/100`). Con `autotest=2` llena respuestas erróneas para revisar la corrección.

## Cómo se desarrolla

Con [Spec Kit](https://github.com/github/spec-kit): primero se escribe qué debe hacer, después cómo, y solo entonces se cambia el código.

| Dónde | Qué hay |
|---|---|
| [`.specify/memory/constitution.md`](.specify/memory/constitution.md) | Las reglas que todo cambio respeta |
| [`specs/001-examen-final-icat/`](specs/001-examen-final-icat/spec.md) | Qué hace el simulador (`spec.md`), cómo está hecho (`plan.md`) y qué se comprobó (`tasks.md`) |
| `pruebas/` | Al menos una prueba por cada requisito `FR-xxx` |

`npm test` corre todas las pruebas, también en un navegador si Playwright está instalado. Deben pasar antes de subir un cambio a `main`.

## Aviso

Es una herramienta de práctica. Los datos de los casos son hipotéticos; los datos del Distrito (fuentes, plantas, entidades) provienen de fuentes públicas. El examen real puede plantear otras preguntas.
