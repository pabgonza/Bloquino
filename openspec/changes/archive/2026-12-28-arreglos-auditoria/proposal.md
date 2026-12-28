# Proposal

## Why

La auditoría del 2026-12-28 encontró seis errores en lo propio que un alumno puede ver en clase:

- Con dos programas, un `contar` dentro de otro con la misma variable da 3 vueltas en vez de 9.
- Con dos programas, `contar` tapa la variable del mismo nombre: fijarla en 50, contar y mostrarla da 4.
- Un brillo calculado que pasa de 100 no se limita, y el LED queda con otro brillo. El escrito a mano sí se limita.
- Agregar una placa, programarla, deshacer y rehacer la trae con el programa inicial.
- En la pestaña que ya no guarda se puede abrir un archivo, y lo que se arma después se pierde.
- Un puerto que no abre queda recordado: la placa no se puede cargar hasta recargar la página.

## What Changes

- Con corrutinas, el contador de `contar` vale solo dentro de su bucle, igual que con un programa.
- El brillo se limita de 0 a 100 cuando el valor puede salirse.
- Rehacer y deshacer traen las placas con lo último que se programó.
- La pestaña atrasada no deja abrir otro proyecto, igual que ya no deja empezar uno nuevo.
- Un puerto que no abre o se desconecta se olvida.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `bloques/generador-corrutinas`: alcance del contador de `contar`.
- `bloques/catalogo-base`: límite del brillo.
- `interfaz/modo-alumno`: programa de una placa al deshacer y rehacer.
- `proyecto/autosave-local`: abrir en la pestaña atrasada.
- `carga/web-serial-uno`: olvidar un puerto que no abre.

## Impact

- `blocks/generador/bloques.ts`, `contexto.ts`, `bloquino/seleccion.ts`, `PaginaAlumno.tsx`, `flash/cargar.ts`.
- Cambia el C++ de los ejemplos 05 y 09. Ningún programa del curso cambia.
