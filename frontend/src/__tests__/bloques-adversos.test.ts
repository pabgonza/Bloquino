/**
 * Programas que un niño arma con naturalidad y rompían el sketch: nombres que
 * chocan, cuentas que desbordan, entradas que se leen dos veces, textos con
 * caracteres raros y pines repetidos.
 */
import { describe, expect, it } from 'vitest';
import { Blockly } from '../blocks/blockly';
import { CATEGORIAS, TEXTO } from '../blocks/catalogo';
import { generar } from '../blocks/generador';
import { choques } from '../blocks/generador/pines';
import {
  type B,
  alIniciar,
  cuandoBoton,
  definir,
  distancia,
  entrada,
  escribir,
  esperar,
  esperarOHasta,
  led,
  nombre,
  num,
  numero,
  parpadeo,
  porSiempre,
  repetir,
  sketch,
  txt,
  usar,
} from './helpers/bloques';

const variables = (...nombres: string[]) => nombres.map((name, i) => ({ name, id: `v${i}` }));
const v = (i = 0) => ({ block: { type: 'variables_get', fields: { VAR: { id: `v${i}` } } } });
const fijar = (VALUE: object, i = 0): B => ({
  type: 'variables_set',
  fields: { VAR: { id: `v${i}` } },
  inputs: { VALUE },
});
const decir = (VALOR: object): B => ({ type: 'ab_decir', inputs: { VALOR } });
const cuenta = (OP: string, A: object, B: object) => ({
  block: { type: 'ab_aritmetica', fields: { OP }, inputs: { A, B } },
});
const azar = (a: number, b: number) => ({ block: { type: 'ab_azar', inputs: { A: num(a), B: num(b) } } });
const contar = (desde: object, hasta: object, ...hace: B[]): B => ({
  type: 'ab_contar',
  fields: { VAR: { id: 'v0' } },
  inputs: { DESDE: desde, HASTA: hasta, DO: { block: hace[0] } },
});
const restringir = (X: object) => ({
  block: { type: 'ab_restringir', inputs: { X, A: num(0), B: num(100) } },
});
const comentario = (TEXTO_: string): B => ({ type: 'ab_comentario', fields: { TEXTO: TEXTO_ } });

describe('nombres de variables', () => {
  const nombreDe = (n: string, ...bloques: B[]) =>
    sketch([alIniciar(fijar(num(5)), ...bloques)], variables(n)).match(/(\w+) = 5;/)![1];

  it.each(['int', 'tone', 'A0', 'String', 'log', 'F', 'setup', 'random', 'Servo', 'B1'])('%s lleva sufijo', (n) => {
    expect(nombreDe(n)).toBe(`${n}_variable`);
  });

  it.each([
    ['distancia', 'distancia'],
    ['paso', 'paso'],
    ['cronometro', 'cronometro'],
    ['mi cuenta', 'mi_cuenta'],
    ['ángulo', 'angulo'],
    ['😀', '_'],
    ['__x', '_x'],
    ['7', '_7'],
  ])('%s, sin choque, queda como %s', (n, cpp) => {
    expect(nombreDe(n)).toBe(cpp);
  });

  it('un nombre del generador choca solo si el programa lo usa', () => {
    expect(nombreDe('cronometro', decir({ block: { type: 'ab_cronometro' } }))).toBe('cronometro_variable');
    expect(nombreDe('vez', repetir(num(2), led('HIGH')))).toBe('vez_variable');
    const dos = sketch([alIniciar(fijar(num(5)), parpadeo(13, 1)), alIniciar(parpadeo(12, 1))], variables('paso'));
    expect(dos).toContain('paso_variable = 5;');
  });

  it('dos nombres que quedan iguales son dos variables', () => {
    const codigo = sketch([alIniciar(fijar(num(1), 0), fijar(num(2), 1), fijar(num(3), 2))], variables('año', 'ano', 'áno'));
    expect(codigo.match(/\w+ = [123];/g)).toEqual(['ano = 1;', 'ano_variable = 2;', 'ano_variable2 = 3;']);
  });

  it('una variable de número y una de texto con el mismo nombre', () => {
    const codigo = sketch(
      [
        alIniciar(fijar(num(1)), {
          type: 'ab_definir_texto',
          fields: { VAR: { id: 't' } },
          inputs: { VALUE: txt('x') },
        }),
      ],
      [...variables('dato'), { name: 'dato', id: 't', type: TEXTO }],
    );
    expect(codigo).toContain('float dato = 0;');
    expect(codigo).toContain('String dato_variable = "";');
  });

  it('el contador de un bloque propio no pisa una variable parecida', () => {
    const partes = [nombre('saltar'), numero('veces')];
    const codigo = sketch(
      [
        alIniciar(fijar(num(5)), usar('s', partes, { veces: num(2) })),
        alIniciar(parpadeo(12, 1)),
        definir('s', partes, repetir(entrada('s', 'veces'), led('HIGH'))),
      ],
      variables('saltar_vez'),
    );
    expect(codigo).toContain('saltar_vez = 5;');
    expect(codigo).toContain('static long saltar_vez_propio;');
  });
});

describe('cuentas sin desborde', () => {
  const linea = (b: B, ...nombres: string[]) =>
    sketch([alIniciar(b)], variables(...nombres)).split('void setup() {')[1];

  it('una multiplicación que no cabe en un int se hace en long; las demás quedan igual', () => {
    expect(linea(decir(cuenta('*', num(200), num(200))))).toContain('println(200L * 200)');
    expect(linea(decir(cuenta('*', num(20), num(20))))).toContain('println(20 * 20)');
    expect(linea(decir(cuenta('+', num(30000), num(30000))))).toContain('println(30000L + 30000)');
    const lectura = { block: { type: 'ab_leer_analogico', fields: { PIN: 'A0' } } };
    expect(linea(decir(cuenta('*', lectura, num(100))))).toContain('println((long)analogRead(A0) * 100)');
    expect(linea(decir(cuenta('*', v(), num(200))), 'x')).toContain('println(x * 200)');
  });

  it('esperar un contador', () => {
    const espera: B = { type: 'ab_esperar', inputs: { S: v() } };
    expect(linea(contar(num(1), num(60), espera), 'i')).toContain('for (int i = 1; i <= 60; i++) {\n    delay(i * 1000L);');
    expect(linea(contar(num(1), num(10), espera), 'i')).toContain('delay(i * 1000);');
    expect(linea(esperar(1))).toContain('delay(1000);');
  });

  it('un contador que el programa cambia, o con un tope grande, es long', () => {
    expect(linea(contar(num(1), num(5), fijar(num(9))), 'i')).toContain('for (long i = 1; i <= 5; i++)');
    expect(linea(contar(num(1), num(40000), led('HIGH')), 'i')).toContain('for (long i = 1; i <= 40000; i++)');
    expect(linea(repetir(num(40000), led('HIGH')))).toContain('for (long vez = 0; vez < 40000; vez++)');
  });

  it('con corrutinas, dos bucles del mismo script comparten el tipo más ancho', () => {
    const codigo = sketch([alIniciar(repetir(num(3), led('HIGH')), repetir(num(40000), led('LOW'))), alIniciar()]);
    expect(codigo.match(/static \w+ vez;/g)).toEqual(['static long vez;']);
  });
});

describe('cada entrada se lee una vez', () => {
  const veces = (codigo: string, que: string) => codigo.split(que).length - 1;
  const clasico = (b: B) => sketch([alIniciar(b)], variables('i'));
  const corrutinas = (b: B) => sketch([alIniciar(b), alIniciar(parpadeo(12, 1))], variables('i'));

  it.each([
    ['clásico', clasico, 'for (long vez = 0, tope = random(1, 7); vez < tope; vez++)'],
    ['corrutinas', corrutinas, 'for (vez = 0, tope = random(1, 7); vez < tope; vez++)'],
  ])('repetir al azar (%s)', (_modo, hacer, esperado) => {
    expect(hacer(repetir(azar(1, 6), led('HIGH')))).toContain(esperado);
  });

  it.each([
    ['clásico', clasico, 'for (long i = 1, tope_i = random(5, 11); i <= tope_i; i++)'],
    ['corrutinas', corrutinas, 'for (i = 1, tope_i = random(5, 11); i <= tope_i; i++)'],
  ])('contar hasta un número al azar (%s)', (_modo, hacer, esperado) => {
    expect(hacer(contar(num(1), azar(5, 10), led('HIGH')))).toContain(esperado);
  });

  it('restringir y mostrar miden una vez', () => {
    const codigo = clasico(decir(restringir(distancia)));
    expect(codigo).toContain('println(restringir(distanciaCm(7, 6), 0, 100))');
    expect(clasico(decir(restringir(v())))).toContain('println(constrain(i, 0, 100))');
    // Sin decimales a la entrada, se escribe sin decimales.
    expect(clasico(decir(restringir(azar(1, 6))))).toContain('println((long)restringir(random(1, 7), 0, 100))');
    const mostrar = { type: 'ab_display_mostrar', inputs: { NUMERO: distancia } };
    expect(veces(clasico(mostrar), 'distanciaCm(7, 6)')).toBe(1);
    expect(clasico({ type: 'ab_display4_preparar', next: { block: mostrar } })).toContain(
      'displayNumero = restringir(distanciaCm(7, 6), 0, 9999);',
    );
  });

  it('el tiempo de esperar o hasta se fija al empezar', () => {
    expect(clasico(esperarOHasta(azar(1, 3)))).toContain('tope = random(1, 4) * 1000; millis() - desde < tope');
  });
});

describe('brillo fuera de 0 a 100', () => {
  const brillo = (BRILLO: object): B => ({ type: 'ab_led_brillo', fields: { PIN: '9' }, inputs: { BRILLO } });
  const linea = (b: B) => sketch([alIniciar(b)], variables('i')).match(/analogWrite.*|for .*/g)!.at(-1);

  it('un valor que puede pasarse se limita, y una medida se lee una vez', () => {
    expect(linea(brillo(v()))).toBe('analogWrite(9, map(constrain(i, 0, 100), 0, 100, 0, 255));');
    expect(linea(brillo(distancia))).toBe('analogWrite(9, map(restringir(distanciaCm(7, 6), 0, 100), 0, 100, 0, 255));');
    expect(linea(contar(num(0), num(255), brillo(v())))).toContain('constrain(i, 0, 100)');
    expect(linea(contar(num(-50), num(50), brillo(v())))).toContain('constrain(i, 0, 100)');
  });

  it('la perilla, un restringir y un contador de 0 a 100 no lo necesitan', () => {
    expect(linea(brillo(restringir(v())))).toBe('analogWrite(9, map(constrain(i, 0, 100), 0, 100, 0, 255));');
    const perilla = { block: { type: 'ab_perilla', fields: { PIN: 'A0' } } };
    expect(linea(brillo(perilla))).not.toContain('constrain');
    expect(linea(contar(num(0), num(100), brillo(v())))).toBe('analogWrite(9, map(i, 0, 100, 0, 255));');
  });
});

describe('los textos no son código', () => {
  it.each(['fin \\', 'fin \\\\ ', '\\'])('comentario %j', (t) => {
    const codigo = sketch([alIniciar(comentario(t), led('HIGH'))]);
    expect(codigo).toMatch(/\/\/[^\\\n]*\n {2}digitalWrite\(13, HIGH\);/);
  });

  it('un salto de línea pegado no se sale del comentario ni del texto', () => {
    const codigo = sketch([alIniciar(comentario('a\ndelay(9);'), decir(txt('a\u0001"\\')))]);
    expect(codigo).toContain('// a delay(9);\n');
    expect(codigo).toContain('println("a \\"\\\\")');
  });

  it('el nombre de un bloque propio terminado en barra', () => {
    const partes = [nombre('saltar'), { tipo: 'rotulo' as const, texto: 'ya \\', id: 'r' }];
    const codigo = sketch([alIniciar(usar('s', partes)), alIniciar(), definir('s', partes, led('HIGH'))]);
    expect(codigo).toMatch(/\/\/ saltar ya ?\n {2}digitalWrite/);
  });
});

describe('azar y tildes en la LCD', () => {
  const lectura = (PIN: string) => ({ block: { type: 'ab_leer_analogico', fields: { PIN } } });

  it('siembra con una entrada analógica que el programa no usa', () => {
    expect(sketch([alIniciar(decir(azar(1, 6)))])).toContain('randomSeed(analogRead(A5));');
    expect(sketch([alIniciar(decir(azar(1, 6)), decir(lectura('A5')))])).toContain('randomSeed(analogRead(A4));');
    const todas = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].map((p) => decir(lectura(p)));
    expect(sketch([alIniciar(decir(azar(1, 6)), ...todas)])).not.toContain('randomSeed');
    expect(sketch([alIniciar(led('HIGH'))])).not.toContain('randomSeed');
  });

  it('la LCD escribe sin tildes; el puerto serie, con ellas', () => {
    const codigo = sketch([alIniciar(escribir(txt('¡Año 25 °C!')), decir(txt('año')))]);
    expect(codigo).toContain('lcd.print("Ano 25 \\337C!");');
    expect(codigo).toContain('println("año")');
    expect(codigo).not.toContain('sinTildes');
  });

  it('un texto guardado en una variable se traduce al mostrarlo, solo si hace falta', () => {
    const programa = (t: string) =>
      sketch(
        [
          alIniciar(
            { type: 'ab_definir_texto', fields: { VAR: { id: 't' } }, inputs: { VALUE: txt(t) } },
            escribir({ block: { type: 'ab_variable_texto', fields: { VAR: { id: 't' } } } }),
          ),
        ],
        [{ name: 'saludo', id: 't', type: TEXTO }],
      );
    expect(programa('niño')).toContain('lcd.print(sinTildes(saludo));');
    expect(programa('hola')).toContain('lcd.print(saludo);');
  });
});

describe('pines que chocan', () => {
  const servo = (pin: number): B => ({ type: 'ab_servo', fields: { PIN: String(pin) }, inputs: { ANGULO: num(90) } });
  const brillo = (pin: number, n = 50): B => ({
    type: 'ab_led_brillo',
    fields: { PIN: String(pin) },
    inputs: { BRILLO: num(n) },
  });
  const nota = (pin: number): B => ({
    type: 'ab_tocar_nota',
    fields: { NOTA: '440', PIN: String(pin) },
    inputs: { S: num(1) },
  });
  const avisos = (...bloques: B[]) => {
    const ws = new Blockly.Workspace();
    Blockly.serialization.workspaces.load({ blocks: { blocks: bloques } }, ws);
    generar(ws);
    const lista = [...choques()].map(([b, t]) => `${b.type}: ${t}`);
    ws.dispose();
    return lista;
  };

  it('servo y brillo en el pin 10', () => {
    expect(avisos(alIniciar(servo(9), brillo(10)))).toEqual([
      'ab_led_brillo: Con el servo en el programa, el pin 10 solo prende y apaga: no puede dar brillo. Pines que sí pueden: 3, 5, 6, 11.',
    ]);
  });

  it('sonido y brillo en el pin 3', () => {
    expect(avisos(alIniciar(nota(8), brillo(3)))[0]).toContain('Con el buzzer en el programa, el pin 3');
  });

  it('sin choque no hay avisos; prender y apagar del todo no necesita brillo', () => {
    expect(avisos(alIniciar(servo(9), brillo(5)))).toEqual([]);
    expect(avisos(alIniciar(servo(9), brillo(10, 100), led('HIGH', 10)))).toEqual([]);
  });

  it('el mismo pin para dos cosas se avisa en los dos bloques, también en un sombrero', () => {
    expect(avisos(alIniciar(servo(9), led('HIGH', 9)))).toEqual([
      'ab_servo: El pin 9 también lo usa un LED. Cambia uno de los dos.',
      'ab_led: El pin 9 también lo usa el servo. Cambia uno de los dos.',
    ]);
    expect(avisos(cuandoBoton(2, led('HIGH', 2)))).toHaveLength(2);
  });

  it('los bloques sueltos no cuentan', () => {
    expect(avisos(alIniciar(servo(9)), led('HIGH', 9))).toEqual([]);
  });

  it('la paleta no propone un pin para dos componentes', () => {
    const paleta = CATEGORIAS.filter((c) => !['pantallas', 'avanzado', 'eventos'].includes(c.id))
      .flatMap((c) => c.paleta ?? [])
      .filter((b) => (b as B).fields) as B[];
    // Los de valor se encajan en un «decir»; los demás van como instrucción.
    const ws = new Blockly.Workspace();
    const programa = paleta.map((b) => {
      const esValor = !!ws.newBlock(b.type as string).outputConnection;
      return esValor ? decir({ block: b }) : b;
    });
    ws.dispose();
    const repetidos = avisos(alIniciar(porSiempre(...programa))).filter((t) => t.includes('también lo usa'));
    expect(repetidos).toEqual([]);
    const conPines = (tipo: string) => paleta.find((b) => b.type === tipo)!;
    expect(avisos(alIniciar(conPines('ab_servo'), { ...conPines('ab_led_rgb') }))).toEqual([]);
  });
});
