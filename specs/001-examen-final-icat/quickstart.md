# Quickstart: comprobar que cumple

## A. Todas las pruebas

`npm test` arma y califica 900 exámenes, prueba cada regla y los documentos y, si está Playwright, presenta
exámenes en un navegador. Toma menos de un minuto y debe terminar en `fail 0`.

## B. A mano, en la página publicada

| # | Hacer | Debe pasar | Requisito |
| --- | --- | --- | --- |
| 1 | Empezar el nivel ×2 con la semilla 2026 en dos equipos | El mismo examen | FR-002 |
| 2 | En práctica, responder un número y tocar "Comprobar" | Corrige, muestra la solución y fija la respuesta | FR-009 |
| 3 | Responder varias, cerrar la página y volver | Se puede continuar con las respuestas | FR-010 |
| 4 | Abrir `?autotest=1&nivel=3&semilla=5` | El título dice `AUTOTEST 100/100` | FR-004 |
