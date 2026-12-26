# Spec Delta

## MODIFIED Requirements

### Requirement: Guardado automático en el navegador
En modo alumno, el editor SHALL guardar el proyecto completo (placa, componentes, cables, bloques, código y modo Texto) en el navegador, sin acción del usuario, a más tardar 2 segundos después del último cambio. Si la página se cierra o se recarga con cambios pendientes, SHALL guardarlos antes de salir. El navegador SHALL conservar el proyecto en curso y, si lo hubo, una copia del último que no se pudo abrir.

#### Scenario: Recargar la página
- **WHEN** el alumno agrega un LED, lo cablea, cambia un bloque, espera 2 segundos y recarga la página
- **THEN** ve el mismo circuito, los mismos cables y los mismos bloques

#### Scenario: Cerrar justo después de un cambio
- **WHEN** el alumno mueve un componente y cierra la pestaña de inmediato
- **THEN** al volver a abrir el editor el componente está donde lo dejó

#### Scenario: Modo Texto
- **WHEN** el alumno pasa a modo Texto, edita el código y recarga la página
- **THEN** el editor abre en modo Texto con el código que escribió

### Requirement: Proyecto guardado dañado
Un proyecto guardado que no se puede leer SHALL NOT impedir abrir el editor: SHALL abrirse el proyecto inicial. Lo guardado SHALL conservarse aparte, sin pisarlo, y la página SHALL avisar y ofrecer descargarlo.

#### Scenario: Datos corruptos
- **WHEN** lo guardado en el navegador no es un proyecto válido
- **THEN** el editor abre con el proyecto inicial, avisa que no pudo abrir el anterior y ofrece descargar una copia

#### Scenario: Seguir trabajando
- **WHEN** el alumno sigue con el proyecto inicial y hace cambios
- **THEN** la copia del proyecto anterior sigue disponible

## ADDED Requirements

### Requirement: Dos pestañas con el mismo proyecto
Si el proyecto guardado cambió desde otra pestaña, la página SHALL NOT sobrescribirlo: SHALL avisar que se abrió en otra pestaña y dejar elegir entre traer esa versión o descargar la propia.

#### Scenario: Cambios en las dos
- **WHEN** el alumno agrega un buzzer en una pestaña y después un servo en otra que ya estaba abierta
- **THEN** la segunda avisa y no guarda, y el buzzer sigue en el proyecto guardado

### Requirement: Página que falla
Si la página deja de funcionar por un error, SHALL mostrar en español una pantalla que permita descargar una copia del proyecto, recargar o empezar de nuevo. Nunca SHALL quedar en blanco.

#### Scenario: Error al dibujar el circuito
- **WHEN** un error impide dibujar el circuito
- **THEN** el alumno ve la pantalla de rescate, y al elegir empezar de nuevo vuelve a un editor que funciona

### Requirement: Guardar mientras se simula
Un cambio hecho con la simulación corriendo SHALL guardarse en el plazo normal, aunque el programa escriba sin parar en el monitor serie.

#### Scenario: Monitor serie ocupado
- **WHEN** el programa escribe en el puerto serie en cada vuelta y el alumno mueve una pieza
- **THEN** el indicador llega a «Guardado» en unos segundos
