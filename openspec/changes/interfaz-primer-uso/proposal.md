# Proposal

> Perfil: solo la propuesta. Specs y tareas se escriben al empezar.

## Why

La revisión del 2026-12-24 recorrió la página como un alumno nuevo en un notebook de 1366 × 768 (`docs/revision-2026-12-24.md`, «Interfaz»):

- Al abrir Código se tapa la mitad derecha del circuito y el lienzo no se reencuadra: en el ejemplo de la barrera, el servo queda cortado.
- Deshacer solo existe como Ctrl+Z.
- Un error de compilación se muestra tal como lo escribe el compilador, en inglés.
- El primer uso es un lienzo vacío, sin una pista de qué hacer.
- En 1024 px la barra se parte en dos líneas y los botones de la placa quedan debajo del zoom.
- Con el teclado, el foco entra a la barra de Velxio, que no se ve: 9 de 60 pulsaciones de Tab.

## What Changes

- **Reencuadrar** al abrir, cerrar o redimensionar el panel de programa, solo si el circuito queda tapado.
- **Botones Deshacer y Rehacer**, que actúan sobre el circuito o los bloques según dónde se trabajó por última vez, igual que el teclado.
- **Errores de compilación en español**: los más comunes explicados (falta un punto y coma, nombre que no existe, no cabe en la placa) y el texto original plegado.
- **Primer uso**: tres pistas cortas (arma, programa, simula) que no vuelven a salir.
- **Barra**: los créditos pasan a «Acerca de», sin perder el enlace al código fuente que pide la AGPL; cabe en una línea en 1024 px.
- **Teclado**: el foco no entra a lo que no se ve, y se nota dónde está.

Fuera: mostrar paleta de componentes y programa a la vez (se evalúa mirando a los niños), modo oscuro, tablet.

## Capabilities

### Modified Capabilities
- `interfaz/distribucion`, `interfaz/identidad`, `interfaz/modo-alumno`.

## Impact

- `bloquino/PaginaAlumno.tsx`, `PanelPrograma.tsx`, `alumno.css`, `bloquino.json`.
- Rehacer las capturas de `docs/guia-de-la-clase/` y `docs/ejemplos/`.

## Decisiones abiertas

1. **Dónde quedan los créditos**: «Acerca de» con el enlace al código a la vista. Recomendación: sí; la licencia pide que el usuario lo pueda encontrar, no que ocupe la barra.
2. **Pistas de primer uso**: propias y mínimas, o un recorrido guiado. Recomendación: mínimas; probar con niños antes de hacer más.
