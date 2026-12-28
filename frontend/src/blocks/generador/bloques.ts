// Generador de cada bloque del catálogo: devuelve su código Arduino y declara
// sus contribuciones en `gen.ctx`.
import { Blockly } from '../blockly';
import { SOMBREROS } from '../catalogo';
import { TECLAS } from '../../bloquino/componentes/teclas';
import { DISPLAY_DIGITOS, DISPLAY_SEGMENTOS, LCD_PINES } from '../catalogo/pantallas';
import { PAQUETES, llenar } from '../paquetes';
import { contextoClasico } from './contexto';
import {
  type Definir,
  type Entrada,
  type Parte,
  type TipoEntrada,
  type Uso,
  definicion,
  esEntrada,
  usos,
} from '../catalogo/misBloques';
import { cierraCiclo } from '../misBloques';
import { nombrar, nombresDeEntradas } from './nombres';

export const gen = Object.assign(new Blockly.CodeGenerator('Arduino'), { ctx: contextoClasico() });

// Encadena cada instrucción con la que le sigue.
gen.scrub_ = (bloque, codigo, soloEste) => {
  const sig = bloque.nextConnection?.targetBlock();
  return codigo + (sig && !soloEste ? gen.blockToCode(sig) : '');
};

// Precedencia de C++ (menor = liga más fuerte), para poner solo los paréntesis necesarios.
const ORDEN = {
  ATOMO: 0,
  UNARIO: 3,
  MULT: 5,
  SUMA: 6,
  RELACION: 8,
  IGUAL: 9,
  Y: 13,
  O: 14,
  NADA: 99,
};
const ORDEN_OP: Record<string, number> = {
  '*': ORDEN.MULT,
  '/': ORDEN.MULT,
  '+': ORDEN.SUMA,
  '-': ORDEN.SUMA,
  '<': ORDEN.RELACION,
  '>': ORDEN.RELACION,
  '==': ORDEN.IGUAL,
  '&&': ORDEN.Y,
  '||': ORDEN.O,
};

type Bloque = Blockly.Block;
const campo = (b: Bloque, nombre: string) => String(b.getFieldValue(nombre));
const valor = (b: Bloque, nombre: string, orden = ORDEN.NADA, vacio = '0') =>
  gen.valueToCode(b, nombre, orden) || vacio;
const valores = (b: Bloque, ...nombres: string[]) => nombres.map((n) => valor(b, n)).join(', ');
const cuerpo = (b: Bloque, nombre = 'DO') => gen.statementToCode(b, nombre);
const condicion = (b: Bloque) => valor(b, 'COND', ORDEN.NADA, 'false');
const esNumero = (codigo: string) => !isNaN(Number(codigo));

/** Llama a una función: repetir ese código en el sketch la llamaría otra vez. */
const llama = (codigo: string) => /\w\(/.test(codigo);

/** Anota para qué se usa el pin elegido en el bloque (ver pines.ts) y lo devuelve. */
const usar = (b: Bloque, uso: string, nombre = 'PIN', brillo = false) => {
  const p = campo(b, nombre);
  gen.ctx.usos.push({ bloque: b, pin: p, uso, brillo });
  return p;
};

/** Lo mismo, y pide su `pinMode`. */
const pin = (b: Bloque, uso: string, modo: string, nombre?: string, brillo?: boolean) => {
  const p = usar(b, uso, nombre, brillo);
  gen.ctx.setup.add(`pinMode(${p}, ${modo});`);
  return p;
};

// ── Tipos de las cuentas ────────────────────────────────────────────────────
// Un int de la placa llega a 32767. Lo escrito a mano y las lecturas son int;
// las variables, float; lo demás, float o long.
const INT = 32767;
const FIJOS: Record<string, number> = {
  ab_angulo: 180,
  ab_leer_digital: 1,
  ab_leer_analogico: 1023,
  ab_tecla_codigo: 255,
};
/** Un número escrito o una entrada de un bloque propio: no cambia mientras corre el bucle. */
const fijo = (b: Bloque, nombre: string) =>
  esNumero(valor(b, nombre)) || b.getInputTargetBlock(nombre)?.type === 'ab_entrada';
const LARGOS = ['ab_perilla', 'ab_mapear', 'ab_azar'];

/** El `contar` que rodea a un bloque y cuenta con su misma variable. */
const bucleDe = (b: Bloque) => {
  let p = b.getSurroundParent();
  while (p && !(p.type === 'ab_contar' && nombreVariable(p) === nombreVariable(b))) p = p.getSurroundParent();
  return p;
};

/** ¿Alcanza un int para contar? Con los dos números escritos, y nada más que lo cambie. */
const cuentaCorta = (b: Bloque) =>
  ['DESDE', 'HASTA'].every((n) => {
    const e = b.getInputTargetBlock(n);
    return (!e || e.type === 'math_number') && cota(e) < INT;
  }) &&
  !b
    .getInputTargetBlock('DO')
    ?.getDescendants(false)
    .some((d) => /^(variables_set|math_change)$/.test(d.type) && nombreVariable(d) === nombreVariable(b));

/** Lo máximo que puede valer un int, sin signo; Infinity si en C++ ya es long o float. */
function cota(b: Bloque | null): number {
  if (!b) return 0;
  if (b.type in FIJOS) return FIJOS[b.type];
  const de = (...nombres: string[]) => nombres.map((n) => cota(b.getInputTargetBlock(n)));
  let n = Infinity;
  if (b.type === 'math_number') n = decimal(b) ? Infinity : Math.abs(Number(campo(b, 'NUM')));
  else if (b.type === 'ab_restringir') n = Math.max(...de('X', 'A', 'B'));
  else if (b.type === 'ab_aritmetica' && campo(b, 'OP') !== '/') {
    const [x, y] = de('A', 'B');
    if (x < Infinity && y < Infinity) n = campo(b, 'OP') === '*' ? x * y : x + y;
  } else if (b.type === 'variables_get') {
    const bucle = bucleDe(b);
    if (bucle && cuentaCorta(bucle))
      n = Math.max(...['DESDE', 'HASTA'].map((e) => cota(bucle.getInputTargetBlock(e))));
  }
  return n > INT ? Infinity : n;
}

/** ¿El valor puede traer decimales (en C++ es float)? */
function decimal(b: Bloque | null): boolean {
  if (!b || b.type in FIJOS || LARGOS.includes(b.type)) return false;
  const alguna = (...nombres: string[]) => nombres.some((n) => decimal(b.getInputTargetBlock(n)));
  if (b.type === 'math_number') return !Number.isInteger(Number(campo(b, 'NUM')));
  if (b.type === 'variables_get') return !bucleDe(b);
  if (b.type === 'ab_aritmetica') return campo(b, 'OP') === '/' || alguna('A', 'B');
  if (b.type === 'ab_restringir') return alguna('X', 'A', 'B');
  return true;
}

/** Segundos de una entrada → milisegundos, ya calculados si es un número. */
const milis = (b: Bloque) => {
  const s = valor(b, 'S', ORDEN.MULT);
  if (esNumero(s)) return String(Math.round(Number(s) * 1000));
  const n = cota(b.getInputTargetBlock('S'));
  return `${s} * 1000${n < Infinity && n * 1000 > INT ? 'L' : ''}`;
};

/** Nombre en C++ de la variable del bloque (`mi cuenta` → `mi_cuenta`). */
const nombreVariable = (b: Bloque) => nombrar(campo(b, 'VAR'), b.getField('VAR')!.getText(), '_variable');

/**
 * Con corrutinas, los nombres de un bloque propio expandido en su uso
 * (entradas y contadores) llevan delante los bloques propios que lo rodean:
 * `parpadear_vez` no pisa al `vez` del `repetir` que rodea al uso.
 */
const prefijo = () =>
  gen.ctx.paralelo && gen.ctx.dentroDe.length ? gen.ctx.dentroDe.join('_') + '_' : '';
/** `n` con ese prefijo, si le toca. */
const propio = (n: string) =>
  prefijo() ? nombrar(`${gen.ctx.dentroDe.join('/')}/${n}`, prefijo() + n, '_propio') : n;

/** Variable usada por el bloque: global, salvo que sea el contador de un `contar` que lo rodea. */
const variable = (b: Bloque) => {
  const v = nombreVariable(b);
  if (bucleDe(b)) return propio(v);
  gen.ctx.globales.add(`float ${v} = 0;`);
  return v;
};

/** Cesión de turno al final de cada vuelta de un bucle que puede no terminar (nada en modo clásico). */
const finDeVuelta = () => gen.ctx.vuelta() && gen.INDENT + gen.ctx.vuelta();

const G = gen.forBlock;

// ── Eventos y control ───────────────────────────────────────────────────────
G.ab_al_iniciar = () => '';
// En modo clásico solo llega aquí el `por siempre` anidado: el del script es loop() (ver index.ts).
G.ab_por_siempre = (b) => `while (true) {\n${cuerpo(b)}${finDeVuelta()}}\n`;
G.ab_esperar = (b) => gen.ctx.esperar(milis(b));
G.ab_repetir = (b) => {
  let nivel = 1;
  for (let p = b.getSurroundParent(); p; p = p.getSurroundParent()) if (p.type === b.type) nivel++;
  const n = nivel > 1 ? String(nivel) : '';
  const v = propio(`vez${n}`);
  const veces = valor(b, 'VECES');
  // Lo que puede cambiar se calcula una vez, antes de empezar.
  if (fijo(b, 'VECES'))
    return `for (${gen.ctx.contador(Number(veces) <= INT ? 'int' : 'long', { [v]: '0' })}; ${v} < ${veces}; ${v}++) {\n${cuerpo(b)}}\n`;
  const tope = propio(`tope${n}`);
  const tipo = decimal(b.getInputTargetBlock('VECES')) ? 'float' : 'long';
  return `for (${gen.ctx.contador(tipo, { [v]: '0', [tope]: veces })}; ${v} < ${tope}; ${v}++) {\n${cuerpo(b)}}\n`;
};
G.ab_mientras = (b) => `while (${condicion(b)}) {\n${cuerpo(b)}${finDeVuelta()}}\n`;
G.ab_contar = (b) => {
  const v = propio(nombreVariable(b));
  const hasta = valor(b, 'HASTA');
  const tope = fijo(b, 'HASTA') ? hasta : nombrar(`tope/${v}`, `tope_${v}`, '_propio');
  const propias = new Set<string>();
  const inicio = gen.ctx.contador(
    cuentaCorta(b) ? 'int' : 'long',
    { [v]: valor(b, 'DESDE'), ...(tope !== hasta && { [tope]: hasta }) },
    propias,
  );
  const bucle = `for (${inicio}; ${v} <= ${tope}; ${v}++) {\n${cuerpo(b)}}\n`;
  // Con corrutinas, entre llaves: el contador vale solo en su bucle, y no tapa
  // la variable del programa ni la de un `contar` que lo rodea.
  return propias.size ? `{\n${gen.prefixLines([...propias, bucle].join('\n'), gen.INDENT)}}\n` : bucle;
};
G.ab_si = (b) => `if (${condicion(b)}) {\n${cuerpo(b)}}\n`;
G.ab_si_sino = (b) => `if (${condicion(b)}) {\n${cuerpo(b)}} else {\n${cuerpo(b, 'SINO')}}\n`;
G.ab_esperar_hasta = (b) => gen.ctx.esperarHasta(condicion(b));
// Espera con tiempo límite: termina al cumplirse el tiempo o la condición.
// Con corrutinas, su macro se agrega solo si se usa (una línea, por __LINE__).
G.ab_esperar_o_hasta = (b) => {
  const ms = milis(b);
  const c = condicion(b);
  if (!gen.ctx.paralelo)
    return fijo(b, 'S')
      ? `for (unsigned long desde = millis(); millis() - desde < (unsigned long)(${ms}) && !(${c});) {}\n`
      : `for (unsigned long desde = millis(), tope = ${ms}; millis() - desde < tope && !(${c});) {}\n`;
  gen.ctx.globales.add(
    '#define ESPERAR_O_HASTA(ms, condicion) do { despierta = millis() + (unsigned long)(ms); paso = __LINE__; case __LINE__: if (!(condicion) && (long)(millis() - despierta) < 0) return; } while (0)',
  );
  return `ESPERAR_O_HASTA(${ms}, ${c});\n`;
};

const CRONOMETRO = 'unsigned long cronometro = 0;';
G.ab_cronometro = () => {
  gen.ctx.globales.add(CRONOMETRO);
  return ['(millis() - cronometro) / 1000.0', ORDEN.MULT];
};
G.ab_reiniciar_cronometro = () => {
  gen.ctx.globales.add(CRONOMETRO);
  return 'cronometro = millis();\n';
};

// ── Luces ───────────────────────────────────────────────────────────────────
G.ab_led = G.ab_pin_digital = (b) => `digitalWrite(${pin(b, 'SALIDA', 'OUTPUT')}, ${campo(b, 'ESTADO')});\n`;
/** Pin de un analogWrite: con 0 o 255 fijos prende o apaga, y no necesita brillo. */
const pinBrillo = (b: Bloque, pwm: string | number, nombre?: string) =>
  pin(b, 'SALIDA', 'OUTPUT', nombre, !['0', '255'].includes(String(pwm)));
/** ¿Va siempre de 0 a 100? La perilla, y un `restringir` o un `contar` entre esos números. */
const esPorcentaje = (b: Bloque | null) => {
  const entre = (de: Bloque, ...topes: string[]) =>
    topes.every((t) => Number(valor(de, t)) >= 0 && Number(valor(de, t)) <= 100);
  if (b?.type === 'ab_restringir') return entre(b, 'A', 'B');
  const bucle = b?.type === 'variables_get' && bucleDe(b);
  return b?.type === 'ab_perilla' || (!!bucle && cuentaCorta(bucle) && entre(bucle, 'DESDE', 'HASTA'));
};
G.ab_led_brillo = (b) => {
  const n = valor(b, 'BRILLO');
  const pwm = esNumero(n)
    ? Math.round(Math.min(100, Math.max(0, Number(n))) * 2.55)
    : `map(${esPorcentaje(b.getInputTargetBlock('BRILLO')) ? n : restringir(`${n}, 0, 100`)}, 0, 100, 0, 255)`;
  return `analogWrite(${pinBrillo(b, pwm)}, ${pwm});\n`;
};
// Cátodo común: nivel alto = encendido. Ánodo común, al revés.
G.ab_led_rgb = (b) =>
  ['R', 'G', 'B']
    .map((canal, i) => {
      const nivel = parseInt(campo(b, 'COLOR').slice(1 + 2 * i, 3 + 2 * i), 16);
      const v = campo(b, 'COMUN') === 'anodo' ? 255 - nivel : nivel;
      return `analogWrite(${pinBrillo(b, v, canal)}, ${v});\n`;
    })
    .join('');

// ── Sonido y movimiento ─────────────────────────────────────────────────────
// La nota la apaga el programa después de la espera, no la duración de
// tone(): si se apagara sola, en la placa real se cruza con el tone() de la
// nota siguiente y esa suena rara.
G.ab_tocar_nota = (b) => {
  const p = pin(b, 'SONIDO', 'OUTPUT');
  return `tone(${p}, ${campo(b, 'NOTA')});\n${gen.ctx.esperar(milis(b))}noTone(${p});\n`;
};
G.ab_silenciar = (b) => `noTone(${pin(b, 'SONIDO', 'OUTPUT')});\n`;
G.ab_servo = (b) => {
  const p = usar(b, 'SERVO');
  gen.ctx.includes.add('#include <Servo.h>');
  gen.ctx.globales.add(`Servo servo${p};`);
  gen.ctx.setup.add(`servo${p}.attach(${p});`);
  return `servo${p}.write(${valor(b, 'ANGULO')});\n`;
};
G.ab_angulo = (b) => [campo(b, 'ANGULO'), ORDEN.ATOMO];

// ── Sensores ────────────────────────────────────────────────────────────────
G.ab_boton = (b) => [`digitalRead(${pin(b, 'BOTON', 'INPUT_PULLUP')}) == LOW`, ORDEN.IGUAL];
G.ab_perilla = (b) => [`map(analogRead(${campo(b, 'PIN')}), 0, 1023, 0, 100)`, ORDEN.ATOMO];
// HC-SR04: tiempo límite de 25 ms (unos 4 m). Sin eco pulseIn da 0 y se
// devuelve 400 para que "lejos" no parezca "pegado".
const DISTANCIA = `float distanciaCm(int disparo, int eco) {
  digitalWrite(disparo, LOW);
  delayMicroseconds(2);
  digitalWrite(disparo, HIGH);
  delayMicroseconds(10);
  digitalWrite(disparo, LOW);
  unsigned long eco_us = pulseIn(eco, HIGH, 25000);
  if (eco_us == 0) {
    return 400;
  }
  return eco_us / 58.0;
}`;
G.ab_distancia = (b) => {
  gen.ctx.funciones.add(DISTANCIA);
  return [`distanciaCm(${pin(b, 'DISTANCIA:DISPARO', 'OUTPUT', 'DISPARO')}, ${pin(b, 'DISTANCIA:ECO', 'INPUT', 'ECO')})`, ORDEN.ATOMO];
};
// DHT11 con la librería del curso. La librería guarda la última lectura y la
// renueva como máximo cada 2 s: leer seguido no frena los otros programas.
const dht = (b: Blockly.Block) => {
  const p = usar(b, 'DHT');
  gen.ctx.includes.add('#include <DHT.h>');
  gen.ctx.globales.add(`DHT dht${p}(${p}, DHT11);`);
  gen.ctx.setup.add(`dht${p}.begin();`);
  return `dht${p}`;
};
G.ab_temperatura = (b) => [`${dht(b)}.readTemperature()`, ORDEN.ATOMO];
G.ab_humedad = (b) => [`${dht(b)}.readHumidity()`, ORDEN.ATOMO];

// ── Operadores y variables ──────────────────────────────────────────────────
G.ab_aritmetica =
  G.ab_comparar =
  G.ab_logica =
    (b) => {
      const op = campo(b, 'OP');
      const orden = ORDEN_OP[op];
      const vacio = orden >= ORDEN.Y ? 'false' : '0';
      // Dos int dan un int: si el resultado no cabe, la cuenta se hace en long.
      const [x, y] = ['A', 'B'].map((n) => cota(b.getInputTargetBlock(n)));
      if (/[-+*]/.test(op) && x < Infinity && y < Infinity && cota(b) === Infinity) {
        const a = valor(b, 'A', ORDEN.UNARIO);
        return [`${esNumero(a) ? `${a}L` : `(long)${a}`} ${op} ${valor(b, 'B', orden)}`, orden];
      }
      // (float) para que 7 ÷ 2 dé 3.5 y no la división entera de C++.
      return [
        `${op === '/' ? '(float)' : ''}${valor(b, 'A', orden, vacio)} ${op} ${valor(b, 'B', orden, vacio)}`,
        orden,
      ];
    };
G.ab_no = (b) => [`!${valor(b, 'A', ORDEN.UNARIO, 'false')}`, ORDEN.UNARIO];
// random(a, b) de Arduino excluye b: se suma 1 para que el máximo pueda salir.
// La placa sortea siempre lo mismo al arrancar: el ruido de una entrada
// analógica sin usar cambia el punto de partida.
G.ab_azar = (b) => {
  const usadas = b.workspace.getAllBlocks(false).map((o) => o.isEnabled() && o.getFieldValue('PIN'));
  const suelta = ['A5', 'A4', 'A3', 'A2', 'A1', 'A0'].find((p) => !usadas.includes(p));
  if (suelta) gen.ctx.setup.add(`randomSeed(analogRead(${suelta}));`);
  const desde = valor(b, 'A');
  const hasta = valor(b, 'B', ORDEN.SUMA);
  return [`random(${desde}, ${esNumero(hasta) ? Number(hasta) + 1 : `${hasta} + 1`})`, ORDEN.ATOMO];
};
G.ab_mapear = (b) => [`map(${valores(b, 'X', 'A', 'B', 'C', 'D')})`, ORDEN.ATOMO];
// constrain() es una macro que repite sus datos: con una medida adentro, mediría
// dos veces.
const RESTRINGIR = `float restringir(float x, float minimo, float maximo) {
  return constrain(x, minimo, maximo);
}`;
const restringir = (datos: string) => {
  if (!llama(datos)) return `constrain(${datos})`;
  gen.ctx.funciones.add(RESTRINGIR);
  return `restringir(${datos})`;
};
G.ab_restringir = (b) => {
  const c = restringir(valores(b, 'X', 'A', 'B'));
  // Sin decimales a la entrada, tampoco a la salida.
  return c.startsWith('r') && !decimal(b) ? [`(long)${c}`, ORDEN.UNARIO] : [c, ORDEN.ATOMO];
};
G.math_number = (b) => {
  const n = Number(b.getFieldValue('NUM'));
  return [String(n), n < 0 ? ORDEN.UNARIO : ORDEN.ATOMO];
};
G.variables_get = (b) => [variable(b), ORDEN.ATOMO];
// Un texto en una variable de número se convierte ("12" → 12; "hola" → 0).
G.variables_set = (b) =>
  `${variable(b)} = ${esTexto(b, 'VALUE') ? `String(${valor(b, 'VALUE')}).toFloat()` : valor(b, 'VALUE')};\n`;
G.math_change = (b) => `${variable(b)} += ${valor(b, 'DELTA')};\n`;

// ── Avanzado ────────────────────────────────────────────────────────────────
G.ab_pin_pwm = (b) => `analogWrite(${pinBrillo(b, valor(b, 'VALOR'))}, ${valor(b, 'VALOR')});\n`;
G.ab_leer_digital = (b) => [`digitalRead(${pin(b, 'LECTURA', 'INPUT')})`, ORDEN.ATOMO];
G.ab_leer_analogico = (b) => [`analogRead(${campo(b, 'PIN')})`, ORDEN.ATOMO];
// ── Texto ───────────────────────────────────────────────────────────────────
// Un número pasa a texto sin decimales si es entero: "3" y no "3.00".
const A_TEXTO = `String aTexto(float n) {
  return n == (long)n ? String((long)n) : String(n);
}`;
function esTexto(b: Bloque, nombre: string) {
  return !!b.getInputTargetBlock(nombre)?.outputConnection?.getCheck()?.includes('String');
}
/** Entrada como texto de C++: tal cual si ya es un texto, convertida si es un número. */
const texto = (b: Bloque, nombre: string, orden = ORDEN.NADA) => {
  if (!b.getInputTargetBlock(nombre)) return '""';
  if (esTexto(b, nombre)) return valor(b, nombre, orden);
  gen.ctx.funciones.add(A_TEXTO);
  return `aTexto(${valor(b, nombre)})`;
};
/** Un literal ("hola") no se puede unir ni comparar en C++: se envuelve en String. */
const objeto = (t: string) => (t.startsWith('"') ? `String(${t})` : t);
const variableTexto = (b: Bloque) => {
  const v = nombreVariable(b);
  gen.ctx.globales.add(`String ${v} = "";`);
  return v;
};
// Un carácter de control pegado en el texto no se puede escribir en C++.
G.text = (b) => [JSON.stringify(campo(b, 'TEXT').replace(/\p{Cc}/gu, ' ')), ORDEN.ATOMO];
G.ab_unir = (b) => [
  `${objeto(texto(b, 'A', ORDEN.SUMA))} + ${texto(b, 'B', ORDEN.SUMA)}`,
  ORDEN.SUMA,
];
G.ab_texto_igual = (b) => [
  `${objeto(texto(b, 'A', ORDEN.IGUAL))} == ${texto(b, 'B', ORDEN.IGUAL)}`,
  ORDEN.IGUAL,
];
G.ab_variable_texto = (b) => [variableTexto(b), ORDEN.ATOMO];
G.ab_definir_texto = (b) => `${variableTexto(b)} = ${texto(b, 'VALUE')};\n`;

// ── Control remoto ──────────────────────────────────────────────────────────
// Receptor infrarrojo con TinyIRReceiver (viene en IRremote): decodifica NEC
// con la interrupción de cambio del pin, sin temporizador, así convive con
// tone() y con Servo. En cada vuelta se anota la tecla nueva; mantenerla
// apretada no cuenta como otra. El receptor es uno: vale el primer pin. Sin
// NO_LED_FEEDBACK_CODE la librería usa el LED del pin 13 como aviso de señal
// y pisa lo que el programa escriba en ese pin.
const NOMBRE_TECLA = `String nombreTecla(int codigo) {
  switch (codigo) {
${TECLAS.map(([nombre, comando]) => `    case ${comando}: return "${nombre}";\n`).join('')}  }
  return "";
}`;
export const control = (b: Bloque) => {
  usar(b, 'CONTROL');
  if (![...gen.ctx.includes].some((i) => i.includes('TinyIRReceiver')))
    gen.ctx.includes.add(
      `#define IR_RECEIVE_PIN ${campo(b, 'PIN')}\n#define NO_LED_FEEDBACK_CODE\n#include <TinyIRReceiver.hpp>`,
    );
  gen.ctx.globales.add('int teclaControl = -1;');
  gen.ctx.globales.add('unsigned int teclasRecibidas = 0;');
  gen.ctx.setup.add('initPCIInterruptForTinyReceiver();');
  gen.ctx.tick.add(
    'if (TinyReceiverDecode() && TinyIRReceiverData.Flags != IRDATA_FLAGS_IS_REPEAT) {\n' +
      '    teclaControl = TinyIRReceiverData.Command;\n' +
      '    teclasRecibidas++;\n' +
      '  }',
  );
};
G.ab_tecla_codigo = (b) => (control(b), ['teclaControl', ORDEN.ATOMO]);
G.ab_tecla_ultima = (b) => {
  control(b);
  gen.ctx.funciones.add(NOMBRE_TECLA);
  return ['nombreTecla(teclaControl)', ORDEN.ATOMO];
};

/** Un script, o la definición de un bloque propio que se usa. */
const raizValida = (r: Bloque) =>
  SOMBREROS.includes(r.type) ||
  (r.type === 'ab_definir' && usos(r.workspace, (r as Definir).definicion).some((u) => u.isEnabled()));

// ── Pantallas ───────────────────────────────────────────────────────────────
// LCD 16x2 en paralelo (4 bits) con LiquidCrystal. Los pines salen del bloque
// «preparar pantalla» del programa; sin él, los del ejemplo de la librería.
const lcd = (b: Bloque) => {
  const preparar = b.workspace
    .getBlocksByType('ab_lcd_preparar', false)
    .find((p) => p.isEnabled() && raizValida(p.getRootBlock()));
  const pines = Object.entries(LCD_PINES).map(([c, p]) => {
    const elegido = preparar ? campo(preparar, c) : p;
    gen.ctx.usos.push({ bloque: preparar ?? b, pin: elegido, uso: `LCD:${c}` });
    return elegido;
  });
  gen.ctx.includes.add('#include <LiquidCrystal.h>');
  gen.ctx.globales.add(`LiquidCrystal lcd(${pines.join(', ')});`);
  gen.ctx.setup.add('lcd.begin(16, 2);');
  return 'lcd';
};
/** Posición que el alumno cuenta desde 1 → índice desde 0. */
const desdeCero = (b: Bloque, nombre: string) => {
  const n = valor(b, nombre, ORDEN.SUMA);
  return esNumero(n) ? String(Number(n) - 1) : `${n} - 1`;
};
G.ab_lcd_preparar = (b) => (lcd(b), '');
// El módulo no tiene tildes ni eñes: lo escrito se traduce al generar y, si el
// texto viene de una variable o del puerto serie, al mostrarlo.
const PARES = [...'áéíóúüñÁÉÍÓÚÜÑ']
  .map((c) => [c, c.normalize('NFD')[0]])
  .concat([['¿', ''], ['¡', ''], ['°', '\\337']]); // 337 octal: el ° de la pantalla
const SIN_TILDES = `String sinTildes(String t) {
  const char *pares[][2] = {${PARES.map(([de, a]) => `{"${de}", "${a}"}`).join(', ')}};
  for (auto &par : pares) {
    t.replace(par[0], par[1]);
  }
  return t;
}`;
const paraLcd = (b: Bloque) => {
  const t = PARES.reduce((s, [de, a]) => s.replaceAll(de, a), texto(b, 'VALOR')).replace(/[^\x20-\x7e]+/g, '?');
  const conTildes = b.workspace
    .getAllBlocks(false)
    .some((o) => o.type === 'ab_serie_texto' || (o.type === 'text' && /[^\x20-\x7e]/.test(campo(o, 'TEXT'))));
  const deAfuera = b
    .getInputTargetBlock('VALOR')
    ?.getDescendants(false)
    .some((o) => ['ab_variable_texto', 'ab_serie_texto', 'ab_entrada'].includes(o.type));
  if (!conTildes || !deAfuera) return t;
  gen.ctx.funciones.add(SIN_TILDES);
  return `sinTildes(${t})`;
};
G.ab_lcd_escribir = (b) => `${lcd(b)}.print(${paraLcd(b)});\n`;
G.ab_lcd_cursor = (b) =>
  `${lcd(b)}.setCursor(${desdeCero(b, 'COLUMNA')}, ${desdeCero(b, 'FILA')});\n`;
G.ab_lcd_borrar = (b) => `${lcd(b)}.clear();\n`;

// Display de 7 segmentos conectado directo a los pines, sin librería. Los
// pines y el tipo salen de su bloque «preparar display»; sin él, un dígito de
// cátodo común en los pines 2 a 8. El de 4 dígitos se multiplexa: en cada
// vuelta de loop() se enciende un dígito distinto, 2 ms cada uno.
const CIFRAS = `// Segmentos de cada cifra: el bit 0 es el segmento A y el 6, el G.
const byte CIFRAS[] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F};`;
const mostrarCifra = (prendido: string, apagado: string) => `// Enciende los segmentos de una cifra; con -1 los apaga todos.
void mostrarCifra(int cifra) {
  for (byte i = 0; i < 7; i++) {
    bool prendido = cifra >= 0 && bitRead(CIFRAS[cifra], i);
    digitalWrite(DISPLAY_SEGMENTOS[i], prendido ? ${prendido} : ${apagado});
  }
}`;
const refrescarDisplay = (activo: string, inactivo: string) => `// Muestra un dígito a la vez, tan rápido que se ven los cuatro encendidos.
void refrescarDisplay() {
  static byte turno = 0;
  static unsigned long ultimo = 0;
  if (micros() - ultimo < 2000) {
    return;
  }
  ultimo = micros();
  digitalWrite(DISPLAY_DIGITOS[turno], ${inactivo});
  turno = (turno + 1) % 4;
  int divisor = 1;
  for (byte i = turno; i < 3; i++) {
    divisor *= 10;
  }
  bool visible = displayNumero >= divisor || (turno == 3 && displayNumero >= 0);
  mostrarCifra(visible ? displayNumero / divisor % 10 : -1);
  digitalWrite(DISPLAY_DIGITOS[turno], ${activo});
}`;
/** Declara el display del programa y dice si es el de 4 dígitos. */
const display = (b: Bloque) => {
  const preparar = ['ab_display4_preparar', 'ab_display_preparar']
    .flatMap((tipo) => b.workspace.getBlocksByType(tipo, false))
    .find((p) => p.isEnabled() && raizValida(p.getRootBlock()));
  const pines = (porDefecto: Record<string, string>) =>
    Object.entries(porDefecto)
      .map(([c, p]) => {
        const elegido = preparar ? campo(preparar, c) : p;
        gen.ctx.usos.push({ bloque: preparar ?? b, pin: elegido, uso: `DISPLAY:${c}` });
        return elegido;
      })
      .join(', ');
  // Cátodo común: segmento encendido en alto y dígito activo en bajo. Ánodo común, al revés.
  const [alto, bajo] = preparar && campo(preparar, 'COMUN') === 'anodo' ? ['LOW', 'HIGH'] : ['HIGH', 'LOW'];
  const ctx = gen.ctx;
  ctx.globales.add(`const byte DISPLAY_SEGMENTOS[] = {${pines(DISPLAY_SEGMENTOS)}};`);
  ctx.globales.add(CIFRAS);
  ctx.funciones.add(mostrarCifra(alto, bajo));
  ctx.setup.add(
    `for (byte i = 0; i < 7; i++) {\n    pinMode(DISPLAY_SEGMENTOS[i], OUTPUT);\n    digitalWrite(DISPLAY_SEGMENTOS[i], ${bajo});\n  }`,
  );
  if (preparar?.type !== 'ab_display4_preparar') return false;
  ctx.globales.add(`const byte DISPLAY_DIGITOS[] = {${pines(DISPLAY_DIGITOS)}};`);
  ctx.globales.add('int displayNumero = -1;');
  ctx.funciones.add(refrescarDisplay(bajo, alto));
  ctx.setup.add(
    `for (byte i = 0; i < 4; i++) {\n    pinMode(DISPLAY_DIGITOS[i], OUTPUT);\n    digitalWrite(DISPLAY_DIGITOS[i], ${alto});\n  }`,
  );
  ctx.tick.add('refrescarDisplay();');
  return true;
};
G.ab_display_preparar = G.ab_display4_preparar = (b) => (display(b), '');
G.ab_display_mostrar = (b) =>
  display(b)
    ? `displayNumero = ${restringir(`${valor(b, 'NUMERO')}, 0, 9999`)};\n`
    : `mostrarCifra(labs(${valor(b, 'NUMERO')}) % 10);\n`;
G.ab_display_apagar = (b) => (display(b) ? 'displayNumero = -1;\n' : 'mostrarCifra(-1);\n');

// ── Puerto serie ────────────────────────────────────────────────────────────
// Se lee por líneas: el número es la línea convertida, así no queda un fin de
// línea suelto que la lectura siguiente tomaría por un 0. Sin fin de línea, la
// lectura espera a lo más 50 ms.
const LEER_TEXTO = `String leerTexto() {
  String linea = Serial.readStringUntil('\\n');
  linea.trim();
  return linea;
}`;
const leerTexto = () => {
  gen.ctx.setup.add('Serial.begin(9600);');
  gen.ctx.setup.add('Serial.setTimeout(50);');
  gen.ctx.funciones.add(LEER_TEXTO);
  return 'leerTexto()';
};
G.ab_decir = G.ab_decir_seguido = (b) => {
  gen.ctx.setup.add('Serial.begin(9600);');
  return `Serial.${b.type === 'ab_decir' ? 'println' : 'print'}(${valor(b, 'VALOR', ORDEN.NADA, '""')});\n`;
};
G.ab_serie_hay = () => {
  gen.ctx.setup.add('Serial.begin(9600);');
  return ['Serial.available() > 0', ORDEN.RELACION];
};
G.ab_serie_numero = () => [`${leerTexto()}.toFloat()`, ORDEN.ATOMO];
G.ab_serie_texto = () => [leerTexto(), ORDEN.ATOMO];
/** Una línea de comentario. Una \\ al final se comería la línea siguiente. */
const comentar = (t: string) => `// ${t.replace(/\p{Cc}/gu, ' ').replace(/\\[\s\\]*$/, '')}\n`;
G.ab_comentario = (b) => comentar(campo(b, 'TEXTO'));

// ── Paquetes de librerías ───────────────────────────────────────────────────
// Cada bloque aporta el include y el objeto global de su librería y devuelve
// su plantilla con los campos elegidos. En un programa simple un bloque puede
// tener una variante bloqueante, que no necesita avanzar en cada vuelta.
for (const p of PAQUETES)
  for (const d of p.bloques)
    G[d.tipo] = (b) => {
      const t = (plantilla: string) => llenar(p, b, plantilla);
      if (d.campos.includes('PIN')) usar(b, p.categoria === 'sonido' ? 'SONIDO' : p.libreria.nombre);
      gen.ctx.includes.add(p.include);
      gen.ctx.globales.add(t(p.global));
      if (d.forma === 'logico') return [t(d.codigo), ORDEN.ATOMO];
      if (d.bloqueante && !gen.ctx.paralelo) return t(d.bloqueante) + '\n';
      if (d.tick) gen.ctx.tick.add(t(p.tick!));
      return `${t(d.codigo)}\n${d.esperarHasta ? gen.ctx.esperarHasta(t(d.esperarHasta)) : ''}`;
    };

// ── Mis bloques ─────────────────────────────────────────────────────────────
// Con un solo programa, cada bloque propio es una función y cada uso, una
// llamada. Con corrutinas, cada uso se expande en su lugar para que sus
// esperas cedan el turno, y sus entradas pasan a `static` del script.
const TIPO: Record<TipoEntrada, string> = { numero: 'float', texto: 'String', sino: 'bool' };

/** Lo que se le da a una entrada en un uso. */
const argumento = (b: Bloque, p: Parte) =>
  p.tipo === 'texto' ? texto(b, p.id) : valor(b, p.id, ORDEN.NADA, p.tipo === 'sino' ? 'false' : '0');

G.ab_mi_bloque = (b) => {
  const def = definicion(b.workspace, (b as Uso).definicion);
  if (!def || cierraCiclo(b as Uso)) return '';
  const funcion = nombrar(def.definicion, def.partes[0].texto, '_bloque');
  const entradas = nombresDeEntradas(def);
  const args = def.partes.filter(esEntrada).map((p) => ({ p, valor: argumento(b, p) }));
  const declarar = ({ p }: (typeof args)[number]) => `${TIPO[p.tipo as TipoEntrada]} ${propio(entradas.get(p.id)!)}`;
  gen.ctx.dentroDe.push(funcion);
  // Corrutinas: las entradas se asignan al entrar a `static` del script.
  const asignar = gen.ctx.paralelo
    ? args.map((a) => {
        gen.ctx.locales.add(`static ${declarar(a)};`);
        return `${propio(entradas.get(a.p.id)!)} = ${a.valor};\n`;
      })
    : [];
  const hace = gen.blockToCode(def.getNextBlock()) as string;
  gen.ctx.dentroDe.pop();
  if (!gen.ctx.paralelo) {
    gen.ctx.funciones.add(`void ${funcion}(${args.map(declarar).join(', ')}) {\n${hace && gen.prefixLines(hace, gen.INDENT)}}`);
    return `${funcion}(${args.map((a) => a.valor).join(', ')});\n`;
  }
  const comentario = def.partes
    .map((p) => (esEntrada(p) ? `(${p.texto} = ${args.find((a) => a.p === p)!.valor})` : p.texto))
    .join(' ');
  return `${comentar(comentario)}${asignar.join('')}${hace}`;
};

// Dentro de su definición, la entrada es el parámetro (o su `static`); fuera,
// vale 0, texto vacío o falso, como en Scratch.
G.ab_entrada = (b) => {
  const e = b as Entrada;
  const raiz = b.getRootBlock() as Definir;
  const nombre =
    raiz.type === 'ab_definir' && raiz.definicion === e.definicion && nombresDeEntradas(raiz).get(e.entrada);
  return [nombre ? propio(nombre) : { numero: '0', texto: '""', sino: 'false' }[e.tipo], ORDEN.ATOMO];
};
