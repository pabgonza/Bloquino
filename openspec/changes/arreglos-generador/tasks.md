# Tasks

## 1. Red de prueba

- [x] 1.1 Test de compilación con entradas adversas: nombres, desbordes, expresiones con efecto, comentarios. Verificar: hoy fallan los casos de la propuesta. Partir de estos casos, no de los arreglos.

## 2. Generador

- [x] 2.1 Un registro de nombres para variables, contadores, Mis bloques e internos, que reemplaza a `RESERVADAS`: sufijo solo si hay choque. Verificar: 1.1 y los tests de Mis bloques.
- [x] 2.2 `esperar` y multiplicaciones en `long` cuando los datos son enteros; contadores de `repetir` y `contar` en `long` si el tope no es un número chico escrito. Las variables son `float`: exactas hasta 16 millones, de ahí el límite de la spec. Verificar: 1.1, y que el parpadeo siga generando `delay(1000);`.
- [x] 2.3 Topes de `repetir` y `contar`, y argumentos de `restringir` y `mostrar` calculados una vez, en los dos modos. Verificar: 1.1 en modo clásico y con corrutinas.
- [x] 2.4 Comentarios en una sola línea y sin `\` final. Verificar: 1.1.
- [x] 2.5 `randomSeed` con una entrada analógica libre. Verificar: test de que no usa un pin del programa. En el simulador puede repetirse: anotarlo.
- [x] 2.6 LCD: transliterar al escribir. Verificar: el sketch de «año» manda «ano».

## 3. Pines

- [x] 3.1 Cada bloque declara pin, uso y temporizador en el contexto; los choques salen como aviso del bloque. Verificar: tests de los escenarios, y ninguno de los 15 ejemplos queda con avisos sin explicación.
- [x] 3.2 Pines por defecto sin repetir, sin cambiar los proyectos guardados. El UNO tiene brillo en 3, 5, 6, 9, 10 y 11; el servo quita 9 y 10 y el sonido 3 y 11, así que el LED RGB va en 3, 5 y 6 y solo choca si además suena algo. Verificar: test de la paleta. Consultar los pines que usan las slides antes de elegir.

## 4. Cierre

- [x] 4.1 Regenerar los ejemplos y los programas del curso que cambien; revisar las slides que muestran ese código.
- [x] 4.2 `RUN_BLOQUES_COMPILE=1`, recorridos y `sala.ps1 --build`.
- [ ] 4.3 En la placa real: esperas largas, azar tras reiniciar y tildes en la LCD. Anotar en `docs/bloquino-prueba-con-el-kit.md`.
