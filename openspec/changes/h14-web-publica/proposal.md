# Proposal

> Perfil: solo la propuesta. Se detalla con el resultado de `h12-compilador-navegador`.

## Why

Hoy Bloquino existe mientras el notebook del profesor está encendido. Publicada en internet, la misma página sirve en la casa, en otra sala y en un Mac, sin Docker, sin la IP del día y sin instalar un certificado para cargar a la placa. Se hace primero **sin cuentas**: así se prueba el alojamiento, el uso sin conexión y los navegadores sin datos de niños de por medio.

## What Changes

- **Sitio estático** con HTTPS en un dominio propio. Con h12 no hay backend.
- **Instalable (PWA)** en Windows y Mac con Chrome o Edge: ícono, ventana propia, funciona sin internet después de la primera visita, abre archivos `.bloquino` y se actualiza sola al volver a abrirla, nunca con un proyecto a medio guardar.
- **Solo Bloquino**: en la versión del alumno no existen `/examples`, `/tools` ni otras páginas de Velxio, no se manda telemetría y una dirección desconocida vuelve al editor. Lo que el alumno no usa sale del primer archivo que se descarga.
- **Entrar liviano**: hoy la primera visita baja unos 28 MB, de los que 25,6 son ngspice, que arranca siempre. Averiguar qué circuitos del kit lo necesitan y cargarlo solo para esos; si resulta que son casi todos, comprimirlo (11,5 MB) y cargarlo después de que la página ya se puede usar.
- **Navegadores**: Chrome y Edge completos; Firefox 151 o superior, por comprobar; Safari simula y dice que para cargar a la placa hace falta otro navegador.
- **Red de seguridad**: versiones fijas de las dependencias. Hoy `package-lock.json` está excluido a propósito, porque uno generado en Windows rompe la construcción en Linux: generarlo en Linux, usar `npm ci` y quitarlo de `.gitignore` y `.dockerignore`. CI en cada push (tests `bloques-*` y `bloquino-*`, compilación de la página, ejemplos; los de Velxio, solo los que pasan en Linux), publicación desde CI, y vuelta a la versión anterior con un clic.
- **Versión a la vista**, con enlace al código de ese mismo commit, que es lo que pide la AGPL.
- **Cabeceras** de seguridad y de caché. Política de contenido compatible con Blockly, Monaco y WebAssembly.
- **Mudanza**: guía para pasar los proyectos de la sala a la web. El navegador guarda por dirección, así que no pasan solos.

Fuera: cuentas, galería pública, la imagen de la sala (sigue como respaldo sin internet).

## Capabilities

### New Capabilities
- `despliegue/web-publica`

### Modified Capabilities
- `interfaz/identidad`, `interfaz/modo-alumno`, `carga/web-serial-uno` (mensaje por navegador).

## Impact

- `App.tsx` y `main.tsx` (Velxio): las rutas y los componentes pesados se cargan solo en modo profe.
- `.github/workflows/`: uno propio; los de Velxio salen (inventario, grupo 19). Actions está deshabilitado en el repo: lo habilita Pablo.
- Requiere de Pablo: comprar el dominio, crear la cuenta del alojamiento y decidir si el código sigue público (con AGPL y la web abierta, tiene que estar disponible).

## Decisiones abiertas

1. **Alojamiento**: Cloudflare Pages (gratis, cabeceras propias, archivos de hasta 25 MiB; el más grande, ngspice, tiene 23,2) o GitHub Pages (gratis, sin cabeceras propias). Recomendación: Cloudflare Pages.
2. **Modo profe en la web**: necesita compilar otras placas en un servidor. Recomendación: no publicarlo; queda en la sala y en desarrollo.
3. **Si h12 no pasa**: esta web necesita un servicio de compilación con aislamiento, cupo por usuario y tope de gasto, y conviene pedir cuenta para compilar. Ahí h15 iría antes de abrirla.
4. **Guardado para uso sin conexión**: solo lo del alumno, no los 95 MB. El objetivo se fija al saber qué pasa con ngspice; con él y el compilador son unos 20 MB comprimidos.
