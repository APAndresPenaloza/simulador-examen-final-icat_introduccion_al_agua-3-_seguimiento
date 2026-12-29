# Data Model: Simulador del Examen Final Integrador de ICAT

## Examen

Sale siempre igual del `nivel` (1 a 3) y la `semilla`. Trae los seis `desafios`, cada uno con su `id` (D1 a
D6), su título, sus puntos y sus preguntas.

## Pregunta

| Tipo | Respuesta | Cómo se califica |
| --- | --- | --- |
| `num` | Un número | Correcta dentro del margen: 2 % o el que diga la pregunta |
| `opc` | Una opción | Todo o nada |
| `multi` | Varias opciones | Aciertos menos errores, sin bajar de cero |
| `tabla` | Una opción por celda | Cada celda vale su parte |
| `texto` | Un texto con límite de palabras | Rúbrica; pasarse del límite reduce a la mitad |
| `auditoria` | Estado, principio y corrección de cada bloque | 40, 30 y 30 % por error; lo marcado de más descuenta |
| `prior` | Criterio, orden, bloque aceptable y recomendación | 10, 40, 20 y 30 % |

## Lo que se guarda en el navegador

| Clave | Qué guarda |
| --- | --- |
| `icat-sim-progreso-v1` | El examen en curso: nivel, semilla, modo, hora de inicio y respuestas |
| `icat-sim-historial-v1` | Los últimos 60 resultados |
