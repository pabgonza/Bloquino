# Proposal

## Why

El trabajo del alumno se puede perder, o la página puede quedar inutilizable, sin que él haga nada raro. Comprobado en la página el 2026-12-24:

- Un proyecto con un bloque que esta versión no conoce, o con una pieza incompleta, deja la página **en blanco, y sigue así al recargar**, porque se guardó solo. Con web y aplicación en versiones distintas, pasará seguido.
- Con dos pestañas abiertas, la última en guardar borra el trabajo de la otra, y las dos dicen «Guardado».

Y leído en el código o con tests: un proyecto guardado ilegible se pisa en silencio; una placa pegada no corre; iniciar varias veces lanza compilaciones paralelas; editar mientras compila ejecuta el programa anterior; un servidor caído se muestra como error del alumno.

Es el cimiento de `h13-mis-proyectos` y de la nube.

## What Changes

- **Validar antes de abrir**: placas, piezas, cables y bloques se revisan sin tocar el proyecto en curso. Si algo no sirve, se avisa en español y nada cambia.
- **Proyecto más nuevo que la página**: se distingue de un archivo dañado y se pide actualizar.
- **Pantalla de rescate**: si la página falla, ofrece descargar una copia y empezar de nuevo, en vez de quedar en blanco.
- **Lo ilegible no se borra**: se guarda aparte y se avisa.
- **Dos pestañas**: la que quedó atrás avisa y deja de guardar.
- **Una cosa a la vez**: compilar, simular y cargar comparten un solo estado «ocupado», y siempre se ejecuta lo que se compiló.
- **Falla de conexión** con su propio mensaje.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `proyecto/archivo`: validación completa y versión del formato.
- `proyecto/autosave-local`: qué pasa con lo ilegible y con dos pestañas. Hoy la spec pide abrir el proyecto inicial «sin mensajes de error»: se reemplaza.
- `simulacion/kit`: se simula el programa que está a la vista.

## Impact

- `bloquino/proyecto.ts`, `PaginaAlumno.tsx`, `seleccion.ts`, `flash/cargar.ts`, `blocks/BlocksPanel.tsx`, `bloquino.json`.
- `utils/vlxFile.ts` y `EditorToolbar.tsx` (Velxio): lo mínimo, con `Bloquino:`.
- El formato no cambia: `.vlx` ya trae `version: 1`. Los proyectos existentes abren igual.
