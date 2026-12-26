# Proposal

> **En espera de `h12-compilador-navegador`** (revisión del 2026-12-24, `docs/revision-2026-12-24.md`). La meta ahora incluye **Mac**, y este plan se escribió solo para Windows.
>
> **Si h12 pasa**, se reescribe mucho más chico: la página de `h14-web-publica` en una ventana de Electron, para Windows y Mac.
> - Salen: `servicio.mjs`, el compilador portátil, `base.json` y su huella, el paquete `.asar` con «Actualizar desde archivo» y `h11`. La aplicación se actualiza entera, porque pesa cerca de un cuarto.
> - Quedan: ventana única, puerto serie, doble clic en un `.bloquino`, menú, driver CH340 y versión a la vista.
> - Se suma en Mac: construcción en GitHub Actions, firma y notarización (US$99 al año; sin ellas el usuario tiene que abrirla desde Ajustes y no hay actualización automática), y una prueba en un Mac real con la placa.
> - En Windows: evaluar la tienda de Microsoft, que firma gratis, si acepta el puerto serie.
>
> **Si h12 no pasa**, sigue este diseño con cuatro correcciones:
> 1. `servicio.mjs` acepta solo nombres `.ino`, `.h`, `.cpp` y `.c`, sin carpetas. Rechazar solo lo que «sale de la carpeta» deja pasar un `sketch.yaml`, que cambia la configuración de `arduino-cli`.
> 2. Tiempo límite por compilación, que termina también los procesos hijos.
> 3. Mac con un `avr-gcc` para ARM: el oficial es `x86_64` y depende de Rosetta, que Apple retira después de macOS 27.
> 4. `window.prompt` no existe en Electron: antes tiene que estar `h13-mis-proyectos`, que lo reemplaza.
>
> En los dos casos, antes de empezar conviene mirar si la web instalable de h14 ya cubre lo que se necesita.

## Why

El primer lanzamiento depende del notebook del profesor: Docker corriendo, red local, dominio y certificado para poder cargar a la placa. Sirve en la sala, pero no en la casa de un alumno ni en otra sala sin el profesor. Una aplicación que se instala en cada notebook y trae todo adentro quita esas dependencias: sin Docker, sin red, sin HTTPS y sin internet.

Velxio tiene una aplicación de escritorio, pero es cerrada y de pago (su envoltorio Tauri no está en el repo), así que Bloquino necesita la suya. Es viable porque la página de alumno le pide muy poco al backend: compilar un sketch para el UNO.

## What Changes

- **Aplicación para Windows** (los notebooks del curso son Windows) con instalador: abre la página de alumno de Bloquino en su propia ventana.
- **Compilación local**: la aplicación trae `arduino-cli`, el core `arduino:avr` y las librerías del kit, y responde ella misma a los dos servicios que usa la página (`/api/compile/start` y `/api/compile/status/<id>`). Sin Python y sin Docker.
- **Carga a la placa** sin HTTPS ni dominio: dentro de la aplicación el origen es local, así que la carga de h7 funciona tal cual; como alternativa, cargar con el propio `arduino-cli`.
- **Proyectos**: el guardado automático y los archivos `.bloquino` siguen igual; abrir un `.bloquino` con doble clic.
- **Modo profe** disponible como hoy.
- **Actualizar la página sin reinstalar**: la aplicación carga la página desde una carpeta propia que se reemplaza con un paquete de decenas de MB (la página compilada pesa 99 MB sin comprimir). Lo pesado (`arduino-cli`, el core AVR y las librerías) queda en el instalador y cambia rara vez. La aplicación muestra qué versión de la página tiene.
- **Una sola publicación**: un script construye, desde el mismo commit, la imagen de la sala, el instalador y el paquete de la página, para que la web y la aplicación nunca queden en versiones distintas.

Fuera de este hito: macOS y Linux, actualización automática (la aplicación no busca ni descarga versiones sola; perfilada en `h11-actualizacion-automatica`), firma de código, tienda de aplicaciones.

## Cuándo empezar

Después de terminar las pruebas con el kit y de que los bugs que salgan estén corregidos en la web, donde corregir cuesta un `sala.ps1 --build`. Los bloques, el generador, el simulador y los ejemplos son los mismos en la web y en la aplicación: se corrigen una vez. Lo que la aplicación duplica es la distribución, así que conviene llegar a ella con la página estable.

## Capabilities

### New Capabilities
- `despliegue/app-instalable`: aplicación de escritorio de Bloquino con compilación local.

### Modified Capabilities
- `carga/web-serial-uno`: la carga funciona también dentro de la aplicación, sin HTTPS.

## Impact

- Carpeta nueva (por ejemplo `app/`) con el envoltorio; el frontend se compila igual que para la imagen de la sala.
- Reutiliza la lista de librerías del kit de h9.
- Tamaño estimado del instalador: unos 400 MB (core AVR 254 MB y `arduino-cli` 37 MB medidos; el resto es el envoltorio y el frontend, sin medir).
- Dependencias de desarrollo nuevas (el envoltorio y su empaquetador): requieren permiso antes de instalar.
- Licencia: AGPLv3, con el enlace al código fuente ya visible en la página.

## Decisiones abiertas (para design.md)

1. **Electron frente a Tauri**: Electron lleva el mismo motor que Chrome, donde está probado todo Bloquino, y soporta Web Serial; pesa unos 100 MB más. Tauri usa el WebView2 del sistema y es más liviano, pero hay que verificar Web Serial y exige Rust. Recomendación: Electron.
2. **Quién compila**: un servicio pequeño dentro de la aplicación que llama a `arduino-cli`, frente a empaquetar el backend Python de Velxio. Recomendación: el servicio pequeño; son dos rutas.
3. **Carga a la placa**: Web Serial (el código de h7) frente a `arduino-cli upload`. Recomendación: decidir tras h7; si Web Serial dio problemas con el CH340, usar `arduino-cli`.
4. **Instalador sin firmar**: Windows muestra el aviso de "editor desconocido". Opciones: aceptarlo y documentarlo, o comprar un certificado de firma. Recomendación: aceptarlo en el primer año.
5. **Driver CH340**: incluirlo en el instalador o documentarlo.
6. **Permisos**: instalar sin ser administrador (por usuario), pensando en notebooks de colegio.
7. **Cómo llega el paquete de la página**: a mano (pendrive o carpeta compartida, y «Actualizar desde archivo» en la aplicación) frente a descargarlo de GitHub cuando hay internet. Recomendación: a mano en este hito; sirve sin internet y no agrega nada que mantener.
