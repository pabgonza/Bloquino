// Contexto de generación: lo que cada bloque aporta al sketch además de su
// propia línea. Los conjuntos guardan sin repetidos y en orden de aparición.
// Los bloques no escriben `delay()` ni declaran contadores: se lo piden al
// contexto, y así el mismo catálogo sirve para los dos modos de generación.
import type { Blockly } from '../blockly';

/** Un pin que usa el programa, y para qué (`LCD:RS`, `SERVO`; ver pines.ts). */
export interface Uso {
  bloque: Blockly.Block;
  pin: string;
  uso: string;
  /** Pide un brillo intermedio: necesita el temporizador del pin */
  brillo?: boolean;
}

/** Tipos de un contador, del más angosto al más ancho. */
const TIPOS = ['int', 'long', 'float'] as const;

export interface Contexto {
  /** `#include <Servo.h>` */
  includes: Set<string>;
  /** Objetos y variables globales */
  globales: Set<string>;
  /** Líneas de inicialización: `pinMode`, `attach`, `Serial.begin` */
  setup: Set<string>;
  /** Código que corre en cada vuelta de `loop()` */
  tick: Set<string>;
  /** Funciones auxiliares completas */
  funciones: Set<string>;
  /** Declaraciones del script en curso que deben sobrevivir a una cesión de turno */
  locales: Set<string>;
  /** Pines que usa el programa */
  usos: Uso[];
  /** El programa se genera con corrutinas: las esperas ceden el turno */
  paralelo: boolean;
  /** Bloques propios que se están generando, del más externo al actual (ver bloques.ts) */
  dentroDe: string[];
  esperar(ms: string): string;
  esperarHasta(condicion: string): string;
  /**
   * Lo que va en el `for` para declarar las variables de un bucle y darles su
   * valor. Con corrutinas la declaración va aparte, en `donde`: por omisión, al
   * comienzo del script.
   */
  contador(tipo: (typeof TIPOS)[number], valores: Record<string, string>, donde?: Set<string>): string;
  /** Lo que va al final de cada vuelta de un bucle que puede no terminar */
  vuelta(): string;
}

const asignar = (valores: Record<string, string>) =>
  Object.entries(valores)
    .map(([nombre, valor]) => `${nombre} = ${valor}`)
    .join(', ');

/** Un solo script: `delay()` y contadores locales, como en las slides del curso. */
export const contextoClasico = (): Contexto => ({
  includes: new Set(),
  globales: new Set(),
  setup: new Set(),
  tick: new Set(),
  funciones: new Set(),
  locales: new Set(),
  usos: [],
  paralelo: false,
  dentroDe: [],
  esperar: (ms) => `delay(${ms});\n`,
  esperarHasta: (condicion) => `while (!(${condicion})) {}\n`,
  contador: (tipo, valores) => `${tipo} ${asignar(valores)}`,
  vuelta: () => '',
});

/**
 * Varios scripts: cada espera cede el turno (macros de index.ts). Una
 * corrutina sin pila pierde sus variables locales al ceder, así que los
 * contadores son `static` del script.
 */
export function contextoCorrutinas(): Contexto {
  const ctx: Contexto = {
    ...contextoClasico(),
    paralelo: true,
    esperar: (ms) => `ESPERAR(${ms});\n`,
    esperarHasta: (condicion) => `ESPERAR_HASTA(${condicion});\n`,
    contador: (tipo, valores, donde = ctx.locales) => {
      for (const nombre of Object.keys(valores)) {
        // Dos bucles del script comparten el nombre: queda el tipo más ancho.
        const previo = TIPOS.findIndex((t) => donde.delete(`static ${t} ${nombre};`));
        donde.add(`static ${TIPOS[Math.max(previo, TIPOS.indexOf(tipo))]} ${nombre};`);
      }
      return asignar(valores);
    },
    vuelta: () => 'CEDER();\n',
  };
  return ctx;
}
