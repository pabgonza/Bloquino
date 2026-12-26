# Prueba a mano con el kit

Lo que el recorrido automático (`scripts/recorrido/`, sesiones 2 a
10 con mouse real) no puede juzgar: cómo se siente y si coincide con el kit de
verdad. Media hora, con la página de alumno (`/editor?alumno`) y el kit al lado.

## Antes de empezar

- Frontend y backend arriba; página en 100 % de zoom.
- En la simulación, **clic derecho** sobre un componente abre su ficha (color
  del LED, ohmios de la resistencia, Rotar, Eliminar); **clic** lo selecciona,
  y Supr lo elimina. Con la simulación corriendo, **clic** sobre un sensor abre
  su panel de valores.

## La lista de trabajo es el HTML

Qué probar, las marcas y las notas están solo en
[bloquino-prueba-con-el-kit.html](bloquino-prueba-con-el-kit.html) (abrirlo en
el navegador): cada armado con su circuito, sus conexiones y sus
comprobaciones, la sala, los arreglos del 2026-12-24 y la página. Las marcas y
notas se guardan en ese navegador; «Copiar resultados» las deja listas para
pegarlas. Una comprobación nueva se agrega ahí, no aquí: este archivo guarda lo
ya probado, las decisiones y material de consulta.

Probado en la placa el 2026-11-14: la rockola (04) con buzzer pasivo, después
del arreglo de «tocar nota».

Probado en la placa el 2026-11-15 (Pablo): armados 1 a 4. Del 1 al 3, todo
bien. En el 4, el LED RGB del kit resultó de ánodo común: de ahí el change
`led-rgb-anodo-comun`. Quedan del 5 al 9.

## Probado sin armar nada (2026-11-13)

Con Playwright sobre la sala (`http://localhost`) y con el clon del kit (CH340)
en COM6 por `scripts/puente-serie.ps1`.

| Prueba | Resultado |
| --- | --- |
| Entrar por `https://192.168.18.111` aceptando el aviso | Contexto seguro, Web Serial disponible, simula y «Cargar a la placa» (placa simulada) termina en «¡Listo!». |
| Tiras de la protoboard | Agujero: marca sus 5; riel: sus 50; cada marca a 0,3 px de su agujero. Igual con la protoboard girada. |
| Ocho componentes seguidos | Quedan en fila arriba, sin encimarse ni tapar la placa. La resistencia de ejemplo de Velxio sí quedaba sobre la placa: el proyecto nuevo ya no la trae. |
| LED sin resistencia | «Revisa tu circuito» en español: «Un LED está conectado sin resistencia…», con «Volver a arreglarlo» y «Simular igual». |
| Recargar a mitad del armado | Vuelven los 10 componentes, todos dentro del lienzo. |
| Simulación con la CPU frenada (DevTools, como un notebook lento) | ÷1: 60 cuadros/s, tiempo real. ÷4: 13 cuadros/s y el parpadeo de 1 s corre al ~60 %. ÷6: 9 cuadros/s, ~40 %. Lo mismo con el parpadeo solo que con el marcador o la estación del tiempo: no depende del circuito. Falta medirlo en un notebook de la sala. |
| Varias placas en la sala (`http://localhost`), parpadeo de 1 s en la Placa 1 | Sin frenar: 1 placa, tiempo real; 2 placas, ~90 %; 3 placas, ~60 %. Con la CPU ÷4: 1 o 2 placas, ~60 %; 3 placas, ~25 %. Cada placa es un AVR más: el cable entre ellas no pesa. |
| Los 10 programas del curso de la tabla de abajo | Cargan y se verifican en el clon (2 a 5 KB, 5 a 8 s cada uno). |
| Monitor serie (órdenes por texto, placa real) | Con fin de línea responde en 17–51 ms; sin fin de línea, en 63–70 ms. |

## Por sesión

Armar lo mismo en la pantalla y en la mesa, con el mismo programa de bloques
(los del curso están en sus `.bloquino`).

| Sesión | Qué mirar |
| --- | --- |
| 2 Parpadeo | El LED de la placa parpadea al mismo ritmo en la pantalla y en la mesa (contar 10 parpadeos). |
| 3 Semáforo | Los LED asientan donde se sueltan. Cambiar el color de dos LED a verde y amarillo desde la ficha. La resistencia baja sola al riel −. |
| 4 Botón | El botón sale ya girado y calza a caballo del canal. ¿Coincide con cómo calza el del kit? Apretar con el mouse prende el LED. |
| 5 Buzzer | Las notas suenan con la altura correcta (comparar con el buzzer real) y sin cortes. Conectarlo al revés: debe sonar igual. |
| 6 Servo y perilla | La perilla se gira arrastrando el dial; para moverla de lugar se toma de la base. El servo sigue a la perilla sin saltos. Con `mover a 0°` y `mover a 180°` no salta: gira a velocidad constante, como en Tinkercad (1,1 s de extremo a extremo). ¿El del kit tarda parecido? |
| 7 Distancia | El panel «Distancia» responde al tiro. Acercar la mano al sensor real y comparar el umbral de 20 cm. |
| 8 Temperatura | Las patitas del módulo en pantalla (S / + / −) están en el mismo orden que en el del kit. |
| 9 LED RGB | Los colores mezclados (amarillo, violeta) se parecen a los del LED real. El del kit es de ánodo común: con `color del LED RGB ánodo común` el color pedido es el que se ve. |
| 10 Integración | Todo junto, sin que la simulación se ponga lenta en un notebook de la sala. |

## Componentes de h8

| Componente | Qué mirar |
| --- | --- |
| Control remoto | **Los códigos de las teclas están supuestos.** Programa: `cuando llega la tecla cualquiera` → `decir código de la última tecla`; cargar a la placa, apretar cada tecla y anotar su número. Si difieren, se corrigen en `frontend/src/bloquino/componentes/teclas.ts`. Mirar también el orden de las patitas del receptor. |
| Pantalla LCD | Cableado real: además de RS, E y D4 a D7, lleva alimentación, RW a GND, luz de fondo y el potenciómetro de contraste. Las letras con tilde no existen en la pantalla real: Bloquino las escribe sin tilde. |
| Displays | Ver si son de cátodo o de ánodo común (terminan en AS o BS) y elegirlo en el bloque `preparar display`. El de 4 dígitos directo a los pines va con resistencias de 1 kΩ por segmento, no de 220 Ω. |
| Puerto serie | Con la placa real, el monitor debe mandar «Nueva línea»; sin fin de línea las lecturas igual llegan, 50 ms después. |

## Cargar a la placa (h7)

Probado con un Arduino UNO original (chip USB 16U2, Optiboot 4.4) y con el
clon del kit (chip USB CH340), que Pablo cargó desde la página el 2026-11-12:
funciona bien.

- Si una placa falla, probar sin navegador para ver la traza de lo enviado y
  recibido:
  `powershell -File scripts\puente-serie.ps1 COM<n>` en una terminal y, en
  otra, desde `frontend\`,
  `$env:BLOQUINO_PUENTE = 4700; $env:BLOQUES_BACKEND_URL = "http://localhost"; npx vitest run src/__tests__/bloquino-carga.test.ts -t "placa real"`.
- Desde un equipo de alumno: entrar por `https://` más la IP, con la autoridad
  instalada o aceptando el aviso, y cargar desde ahí.

## Programas del curso en bloques

El curso pasa a mostrar cada programa en bloques (`sketches/sesion-NN/<nombre>/<nombre>.bloquino`
en `Curso_Arduino`). Todos compilan y simulan; estos se
apartan del `.ino` porque no hay bloque exacto, y conviene oírlos o verlos en
la placa real:

| Programa | Qué cambia | Qué mirar |
| --- | --- | --- |
| S4 `contador` | Las variables de bloques son decimales | El monitor muestra «1.00, 2.00…»: ¿molesta? |
| S5 `sirena` | 659 Hz en vez de 660 (menú de notas) | Suena igual. |
| S5 `piano` | Nota de 0,1 s mientras se aprieta, en vez de sonar hasta soltar | Sin cortes al mantener apretado; con dos botones, las notas se turnan. |
| S6 `perilla` y `saludo_perilla` | Perilla de 0 a 100 en vez de 0 a 1023 | El servo recorre todo el ángulo. |
| S7 `theremin` | Cuatro notas por tramos de 15 cm en vez de un tono continuo | ¿Sigue siendo divertido? |
| S7 `estacionamiento_pito` | Pitido de 0,1 s en rojo | Suena casi continuo. |
| S8 `fiebre` y `fiebre_aviso` | Nota de 1 s en vez de un tono sin fin | Sobre 30 °C suena seguido. |
| S9 `lampara_humor` | Sin eco el sensor da 400 cm: con la rueda queda rojo, igual que a 5 cm | Sin mano delante, el color. |

## Decisiones tomadas

- **Botón de la sesión 4**: el curso pasa a armarlo como Bloquino, entre el pin
  y GND con la resistencia interna del pin (apretado = LOW). Se cambia en las
  slides del curso.
- **Slide de la sesión 8**: el curso pasa a dibujar el DHT11 «S / + / −», como
  el módulo del kit y el de la pantalla.
- **Ficha del componente**: se queda con clic derecho. Un clic selecciona;
  Supr elimina lo seleccionado y R lo gira.
- **Proyecto nuevo** (2026-11-13): parte solo con la placa, sin el LED y la
  resistencia de ejemplo de Velxio.
