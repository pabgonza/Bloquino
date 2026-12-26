// Nombres de C++ de lo que nombra el alumno. Cada variable, bloque propio y
// entrada conserva su nombre; solo si choca con algo lleva un sufijo.
import type { Blockly } from '../blockly';
import { type Definir, definiciones, esEntrada, limpiar } from '../catalogo/misBloques';
import { PAQUETES } from '../paquetes';
import reservados from './reservados.json';

// Palabras de C++, de Arduino y de las librerías del kit, sacadas del
// compilador con scripts/nombres-reservados.py.
const RESERVADOS = new Set(reservados.split(' '));
// Lo que declara este generador: ocupa el nombre solo si el programa lo usa.
const INTERNOS = new RegExp(
  '^(aTexto|sinTildes|restringir|distanciaCm|leerTexto|nombreTecla|mostrarCifra|refrescarDisplay|' +
    'EMPEZAR|TERMINAR|CEDER|ESPERAR|ESPERAR_HASTA|ESPERAR_O_HASTA|paso|despierta|desde|cronometro|lcd|' +
    'teclaControl|teclasRecibidas|vistas|displayNumero|CIFRAS|DISPLAY_SEGMENTOS|DISPLAY_DIGITOS|' +
    [
      '(programa|vez|tope|servo|dht)\\d*',
      // El objeto de cada paquete: `BuzzerMusic musica{PIN}(…)` → musica8.
      ...PAQUETES.map((p) => p.global.split(/[\s(;=]+/)[1].replace(/\{\w+\}/g, '\\w+')),
    ].join('|') +
    ')$',
);

const dados = new Map<string, string>();
let usados = new Set<string>();
let enElPrograma: (n: string) => boolean = () => true;

const ocupado = (n: string) =>
  usados.has(n) || RESERVADOS.has(n) || (INTERNOS.test(n) && enElPrograma(n));

function libre(texto: string, sufijo: string, tomado = ocupado) {
  let n = limpiar(texto).replace(/^__+/, '_'); // con dos, C++ los reserva
  if (tomado(n)) n += sufijo;
  const base = n;
  for (let i = 2; tomado(n); i++) n = base + i;
  return n;
}

/** El nombre dado a `clave`; la primera vez lo elige a partir de `texto`. */
export function nombrar(clave: string, texto: string, sufijo: string) {
  if (!dados.has(clave)) {
    dados.set(clave, libre(texto, sufijo));
    usados.add(dados.get(clave)!);
  }
  return dados.get(clave)!;
}

/** Empieza de nuevo: primero las variables y después los bloques propios. */
export function nombrarTodo(ws: Blockly.Workspace, internoEnUso: typeof enElPrograma) {
  dados.clear();
  usados = new Set();
  enElPrograma = internoEnUso;
  for (const v of ws.getVariableMap().getAllVariables()) nombrar(v.getId(), v.getName(), '_variable');
  for (const d of definiciones(ws)) nombrar(d.definicion, d.partes[0].texto, '_bloque');
}

/** Nombre de cada entrada de un bloque propio, por su id: solo valen dentro de él. */
export function nombresDeEntradas(def: Definir) {
  const propios = new Set<string>();
  return new Map(
    def.partes.filter(esEntrada).map((p) => {
      const n = libre(p.texto, '_entrada', (x) => propios.has(x) || ocupado(x));
      propios.add(n);
      return [p.id, n];
    }),
  );
}
