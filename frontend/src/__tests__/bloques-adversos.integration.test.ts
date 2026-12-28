/**
 * Los programas de bloques-adversos.test.ts, compilados contra el backend y
 * corriendo en el simulador AVR de Velxio. Solo con RUN_BLOQUES_COMPILE=1:
 *
 *   RUN_BLOQUES_COMPILE=1 npx vitest run src/__tests__/bloques-adversos.integration.test.ts
 */
import { describe, expect, it } from 'vitest';
import { TEXTO } from '../blocks/catalogo';
import { AVRSimulator } from '../simulation/AVRSimulator';
import { PinManager } from '../simulation/PinManager';
import {
  type B,
  CON_BACKEND,
  alIniciar,
  compilar,
  definir,
  distancia,
  entrada,
  escribir,
  led,
  nombre,
  num,
  numero,
  parpadeo,
  repetir,
  sketch,
  txt,
  usar,
} from './helpers/bloques';

const MS = 16_000; // ciclos de CPU por milisegundo (16 MHz)
const v = (id: string) => ({ block: { type: 'variables_get', fields: { VAR: { id } } } });
const fijar = (id: string, VALUE: object): B => ({ type: 'variables_set', fields: { VAR: { id } }, inputs: { VALUE } });
const decir = (VALOR: object): B => ({ type: 'ab_decir', inputs: { VALOR } });
const por = (A: object, B: object) => ({ block: { type: 'ab_aritmetica', fields: { OP: '*' }, inputs: { A, B } } });
const azar = (a: number, b: number) => ({ block: { type: 'ab_azar', inputs: { A: num(a), B: num(b) } } });
const contar = (id: string, DESDE: object, HASTA: object, hace: B): B => ({
  type: 'ab_contar',
  fields: { VAR: { id } },
  inputs: { DESDE, HASTA, DO: { block: hace } },
});

/** Corre el programa y da lo que escribió por el puerto serie. */
async function serie(ms: number, bloques: B[], variables: B[] = []) {
  const sim = new AVRSimulator(new PinManager());
  sim.loadHex((await compilar(sketch(bloques, variables))).hex);
  let texto = '';
  let encendido = false;
  sim.onSerialData = (c) => (texto += c);
  sim.onPinChangeWithTime = (pin, estado) => pin === 13 && (encendido = estado);
  while (sim.getCurrentCycles() < ms * MS) sim.step();
  return { lineas: texto.trim().split(/\r?\n/), encendido };
}

describe.skipIf(!CON_BACKEND)('programas adversos en el simulador', { timeout: 120_000 }, () => {
  const NOMBRES =
    'int tone A0 String cronometro vez tope desde paso Serial log F B1 año ano áno setup random lcd servo9 ñ 7 😀 😃 __x programa1 map'.split(' ');
  const vars = NOMBRES.map((name, i) => ({ name, id: `v${i}` }));

  it('cada variable, con cualquier nombre, guarda lo suyo', async () => {
    const fijadas = NOMBRES.map((_, i) => fijar(`v${i}`, num(i + 1)));
    const dichas = NOMBRES.map((_, i) => decir(v(`v${i}`)));
    const { lineas } = await serie(
      700,
      [alIniciar(...fijadas, repetir(num(2), led('HIGH')), ...dichas, decir({ block: { type: 'ab_cronometro' } }))],
      vars,
    );
    expect(lineas.slice(0, -1).map(Number)).toEqual(NOMBRES.map((_, i) => i + 1));
  });

  it('con dos programas, una variable «paso» no corrompe a ninguno', async () => {
    const espera: B = { type: 'ab_esperar', inputs: { S: num(0.1) } };
    const { lineas } = await serie(
      400,
      [alIniciar(fijar('p', num(5)), espera, decir(v('p')), espera, decir(v('p'))), alIniciar(parpadeo(12, 0.05))],
      [{ name: 'paso', id: 'p' }],
    );
    expect(lineas).toEqual(['5.00', '5.00']);
  });

  it('200 × 200, y una espera de 66 segundos que sale de un contador', async () => {
    const espera: B = { type: 'ab_esperar', inputs: { S: v('i') } };
    const { lineas } = await serie(
      800,
      [
        alIniciar(
          decir(por(num(200), num(200))),
          contar('i', num(66), num(66), { ...decir(por(v('i'), num(1000))), next: { block: espera } }),
          decir(txt('fin')),
        ),
      ],
      [{ name: 'i', id: 'i' }],
    );
    // 66 000 ms en 16 bits son 464: con el desborde ya habría dicho «fin».
    expect(lineas).toEqual(['40000', '66000']);
  });

  it('repetir al azar sortea una vez, en los dos modos', async () => {
    // Con el tope sorteado en cada vuelta, el número de vueltas no sería el sorteado.
    const cuerpo = [
      repetir(num(8), {
        ...decir(txt('-')),
        next: { block: repetir(azar(3, 3), decir(txt('x'))) },
      }),
    ];
    for (const otros of [[], [alIniciar(parpadeo(12, 0.1))]]) {
      const { lineas } = await serie(300, [alIniciar(...cuerpo), ...otros]);
      expect(lineas).toEqual(Array.from({ length: 8 }, () => ['-', 'x', 'x', 'x']).flat());
    }
  });

  it('contar dentro de contar con la misma variable, sin tocar la del programa, en los dos modos', async () => {
    const vuelta: B = { ...decir(txt('x')), next: { block: { type: 'ab_esperar', inputs: { S: num(0.01) } } } };
    const programa = [
      fijar('i', num(50)),
      contar('i', num(1), num(3), contar('i', num(1), azar(3, 3), vuelta)),
      decir(v('i')),
    ];
    for (const otros of [[], [alIniciar(parpadeo(12, 0.1))]]) {
      const { lineas } = await serie(500, [alIniciar(...programa), ...otros], [{ name: 'i', id: 'i' }]);
      expect(lineas).toEqual([...Array(9).fill('x'), '50.00']);
    }
  });

  it('un comentario con barra al final no se come el bloque siguiente', async () => {
    const { encendido } = await serie(200, [
      alIniciar({ type: 'ab_comentario', fields: { TEXTO: 'enciendo \\' } }, led('HIGH')),
    ]);
    expect(encendido).toBe(true);
  });

  it('compila todo lo demás que genera funciones auxiliares', async () => {
    const partes = [nombre('int'), numero('x'), { tipo: 'rotulo' as const, texto: 'ya \\', id: 'r' }];
    const cosas = [
      usar('b', partes, { x: num(3) }),
      escribir({ block: { type: 'ab_variable_texto', fields: { VAR: { id: 't' } } } }),
      decir({ block: { type: 'ab_restringir', inputs: { X: distancia, A: num(0), B: num(100) } } }),
      decir({ block: { type: 'ab_restringir', inputs: { X: azar(1, 9), A: num(0), B: num(5) } } }),
      { type: 'ab_definir_texto', fields: { VAR: { id: 't' } }, inputs: { VALUE: txt('ñandú "¿\\') } },
      { type: 'ab_esperar_o_hasta', inputs: { S: azar(1, 2) } },
      contar('i', azar(1, 2), azar(3, 4), decir(v('i'))),
    ];
    const definicion = definir('b', partes, repetir(entrada('b', 'x'), decir(entrada('b', 'x'))));
    const variables = [{ name: 'case', id: 'i' }, { name: 'case', id: 't', type: TEXTO }];
    for (const otros of [[], [alIniciar(parpadeo(13, 0.1))]])
      await compilar(sketch([alIniciar(...cosas), definicion, ...otros], variables));
  });
});
