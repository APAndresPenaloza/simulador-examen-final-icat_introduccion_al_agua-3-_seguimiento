# Implementation Plan: Simulador del Examen Final Integrador de ICAT

**Branch**: `001-examen-final-icat` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

## Summary

Un generador arma cada examen a partir del nivel y la semilla, y un calificador le pone puntaje a cada tipo
de respuesta. La página solo muestra y guarda. Al adoptar la especificación se agregaron las pruebas de cada
requisito y las de navegador.

## Technical Context

**Language/Version**: JavaScript, HTML y CSS sin compilar. Node.js 22 o superior, solo para las pruebas

**Primary Dependencies**: ninguna

**Storage**: el almacenamiento del navegador

**Testing**: `node --test`. Las de navegador usan Playwright si está instalado; si no, se saltan

**Target Platform**: navegadores actuales, en computador y celular

**Project Type**: sitio web estático, publicado con GitHub Pages

**Performance Goals**: el examen aparece al instante: armarlo toma milésimas de segundo

**Constraints**: sin conexión y sin servidor (FR-011, FR-012)

**Scale/Scope**: seis desafíos, tres niveles

## Constitution Check

| Principio | Cómo se cumple |
| --- | --- |
| I. El examen es justo | `pruebas/prueba.js` arma y califica 900 exámenes (FR-004) |
| II. Se parece al de verdad | FR-001 fija los puntos de la versión VB; el aviso está en la página y en el README |
| III. Del estudiante | FR-010 cierra la página a mitad del examen; FR-012 busca cualquier envío de datos |
| IV. Se abre y funciona | FR-011 y FR-013 revisan la copia local y el celular |

Revisado antes de investigar y después de diseñar: cumple, sin excepciones.

## Project Structure

### Documentation (this feature)

```text
specs/001-examen-final-icat/
├── spec.md
├── plan.md             # Este archivo
├── research.md         # Decisiones que se conservan y por qué
├── data-model.md       # Los datos y sus reglas
├── quickstart.md        # Cómo comprobarlo
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
index.html               # La página
js/banco.js              # Contenidos fijos: tren, principios, cuerpos de agua, entidades, actores
js/examen.js             # Genera por nivel y semilla, y califica
js/figuras.js            # Dibujos del tren y de los cuerpos de agua
js/app.js                # Inicio, examen, práctica, resultado e historial
css/estilos.css
pruebas/                 # Motor, especificación y navegador
```

**Structure Decision**: el generador aparte de la página, para armar cientos de exámenes de prueba sin abrir
un navegador.

## Complexity Tracking

Sin excepciones a la constitución.
