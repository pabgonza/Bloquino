# Proposal

> Perfil: solo la propuesta. Specs, diseño y tareas se escriben con `proyecto-seguro` implementado.

## Why

Bloquino guarda un solo proyecto por navegador, sin nombre a la vista, y «Nuevo» lo borra. Los 15 ejemplos existen, pero para abrir uno hay que conocer la dirección del archivo. Es la diferencia más grande con Scratch y el paso previo a la nube: sin identificador, fecha y revisión por proyecto no hay qué sincronizar.

## What Changes

- **Mis proyectos**: pantalla con los proyectos del equipo, con miniatura, nombre y fecha. Abrir, renombrar, duplicar y borrar, con forma de deshacer el borrado.
- **Nombre en la barra**, editable. «Nuevo» crea otro proyecto en vez de borrar el que hay.
- **Ejemplos** en la misma pantalla. Abrir uno crea una copia.
- **`Almacen`**: `listar`, `leer`, `guardar(id, proyecto, revisión)`, `borrar`. Primera versión sobre IndexedDB; la nube será la segunda (`h15`).
- **Migración**: el proyecto que hoy está en `localStorage` pasa a ser el primero de la lista.
- **Diálogos propios** en vez de `alert`, `confirm` y `prompt`, también para crear variables en Blockly: `prompt` no existe en Electron.
- **Pedir al navegador que no borre lo guardado** (`navigator.storage.persist`).

Fuera: cuentas, compartir, carpetas.

## Capabilities

### New Capabilities
- `proyecto/mis-proyectos`

### Modified Capabilities
- `proyecto/autosave-local` (deja de ser uno solo), `proyecto/archivo` («Nuevo» y «Abrir» ya no reemplazan), `proyecto/ejemplos`.

## Impact

- `bloquino/proyecto.ts` se parte en tres: leer y escribir el formato, el almacén y el guardado automático.
- Guía de la clase y recorridos: cambian Nuevo y Abrir.

## Decisiones abiertas

1. **Qué se ve al entrar**: el último proyecto o la lista. Recomendación: el último, como hoy; la lista a un clic.
2. **Computador compartido sin cuentas**: todos ven los proyectos de todos. Recomendación: aceptarlo y decirlo; lo resuelven las cuentas.
3. **Miniatura**: dibujo del circuito al guardar. Medir cuánto cuesta en un notebook débil; si es mucho, un ícono.
4. **Papelera**: 30 días en el equipo. Recomendación: sí.
