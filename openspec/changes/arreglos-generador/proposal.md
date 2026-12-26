# Proposal

## Why

Hay programas de bloques que un niño arma con naturalidad y que no compilan o hacen otra cosa. Encontrados el 2026-12-24 compilando los sketches generados (`docs/revision-2026-12-24.md`):

- Una variable llamada `int`, `tone`, `A0` o `cronometro` no compila. Llamada `paso`, con dos programas, corrompe la ejecución sin avisar.
- `contar i de 1 a 60` con `esperar (i) segundos` espera días a partir de 33: el cálculo desborda. Lo mismo `200 × 200`.
- `repetir (número al azar)` y `restringir (distancia…)` vuelven a sortear o a medir a mitad de camino.
- Un comentario terminado en `\` borra la línea siguiente.
- «Número al azar» da siempre la misma secuencia al encender la placa.
- El servo quita el brillo a los pines 9 y 10, y el buzzer a 3 y 11, sin que nadie lo diga. La paleta propone servo en 9 y LED RGB en 9, 10 y 11.

## What Changes

- **Cualquier nombre de variable sirve.** Si choca con una palabra de C++, de Arduino o del propio generador, o con otra variable, lleva un sufijo en el código. Los demás nombres quedan igual, para que el código siga pareciéndose al de las slides.
- **Las cuentas no desbordan** en las esperas, los contadores ni las multiplicaciones, hasta 16 millones.
- **Una entrada se evalúa una vez** por ejecución del bloque, como en Scratch.
- **Azar distinto en cada arranque.**
- **Comentarios y textos** no pueden alterar el programa.
- **Tildes en la pantalla LCD**: se escriben sin tilde, como el módulo real sabe mostrarlas.
- **Aviso de pines que chocan**, en el bloque: el mismo pin para dos cosas distintas, brillo en un pin que el servo o el buzzer dejan sin brillo.
- La paleta deja de proponer el mismo pin para dos cosas. Con servo, LED RGB y sonido a la vez, un choque es inevitable en el UNO: ahí queda el aviso.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `bloques/generador-clasico`: nombres, cuentas y una sola evaluación (valen también con corrutinas).
- `bloques/catalogo-base`: azar y aviso de pines.

## Impact

- `blocks/generador/bloques.ts`, `contexto.ts`, `index.ts`, `blocks/catalogo/`, `bloques.json`.
- Cambia el C++ de algunos ejemplos y programas del curso: `bloquino-ejemplos.test.ts` dice cuáles. Regenerarlos, y revisar si alguna slide de `Curso_Arduino` muestra ese código.
