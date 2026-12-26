# Proposal

> Perfil con prueba previa. Primero la prueba (abajo), con criterio de paso. Specs, diseño y tareas se escriben solo si pasa.

## Why

Hoy simular exige un servidor que compile. Eso define todo lo que viene:

- **Web en internet**: un servicio que ejecuta código ajeno, con aislamiento, cupos, costo y alguien que lo atienda.
- **Aplicación**: unos 400 MB con el compilador adentro. En Mac no tiene futuro: las herramientas de `arduino:avr` 1.8.8 para Mac son solo `x86_64` (comprobado en el índice de Arduino el 2026-12-24) y Apple [retira Rosetta](https://developer.apple.com/news/?id=w5ngl9k2) después de macOS 27.
- **Sala**: Docker en el notebook del profesor.

Existe `avr-gcc` compilado a WebAssembly, que hace el mismo trabajo en el navegador del alumno: [`edrys-labs/avr-gcc-wasm`](https://github.com/edrys-labs/avr-gcc-wasm), GPL-3.0. Usa el mismo compilador 7.3.0 de Arduino, compara sus resultados con `arduino-cli` y trae cinco de las seis librerías del kit en las mismas versiones. Falta BuzzerMusic.

## La prueba

Requiere el permiso de Pablo para bajar y construir ese proyecto con Docker. Sin tocar el código de la página: un worker en una página suelta y, para simular, el recorrido intercepta `/api/compile/` y responde con lo que compiló el worker.

| Criterio | Pasa si |
|---|---|
| Programas | Los 15 ejemplos, los tests de integración de bloques y los programas del curso compilan |
| Mismo comportamiento | Cada ejemplo simula igual que con `arduino-cli` (recorrido `ejemplos`) |
| Placa real | Servo, LCD, una canción, control remoto, DHT11 y sensor de distancia corren en el UNO. Los tres últimos dependen de tiempos cortos, y sin LTO el código cambia |
| Tamaño | Ninguno pasa del 75 % de la memoria de programa ni usa más de 50 bytes de RAM que hoy |
| Errores | Un error de sintaxis da la misma línea y mensaje |
| Tiempo | Menos de 5 s la primera vez y de 2 s las siguientes, en el notebook más débil de la sala |
| Descarga | Menos de 10 MB comprimidos con las librerías del kit |
| Construcción | Se rehace desde el código fuente en Docker, con versiones fijas y BuzzerMusic incluida |

Adelanto medido: el compilador del navegador no tiene la optimización LTO. Sin ella, con el `arduino-cli` de la sala, los ejemplos crecen entre 4 % y 73 %, y el mayor llega a 9,5 KB de 32 KB.

**Si no pasa**: la web usa un servicio de compilación endurecido, y h10 sigue con su diseño y las correcciones anotadas en él. En Mac haría falta construir un `avr-gcc` para ARM.

## What Changes (si pasa)

- `Compilador`: una interfaz con dos versiones, la del navegador y la del servidor. La página de alumno usa la del navegador. El modo profe usa el servidor, si lo hay, para otras placas y librerías.
- Los archivos del compilador se construyen con un guion del repo, se publican como release de Bloquino y se sirven desde la misma dirección que la página. Nada se pide a sitios ajenos.
- `librerias-kit.txt` sigue siendo la lista única: también la lee ese guion.
- Se cargan después de que la página ya se puede usar, y quedan guardados para la próxima vez.
- La sala pasa a servir archivos; compilar en el servidor queda como respaldo un tiempo y después sale.

## Capabilities

### New Capabilities
- `compilacion/navegador`

### Modified Capabilities
- `despliegue/imagen-sala`

## Impact

- `services/compilation.ts` (Velxio): el punto donde se elige el compilador.
- Licencia: GPL-3.0 puede combinarse con AGPL-3.0. Hay que ofrecer el código fuente de los binarios que se publican y sus avisos.

## Riesgos

- [Proyecto de semanas de vida, con dos autores] → se fija una versión y se construye y guarda aquí; si lo abandonan, lo que hay sigue sirviendo, porque el núcleo AVR casi no cambia.
- [Mantener un guion de construcción de media hora] → corre solo al cambiar una librería.
- [Memoria en notebooks débiles] → es un criterio de la prueba.
- [Safari y Firefox] → probar los dos: la simulación debe funcionar ahí aunque Safari no cargue a la placa.
