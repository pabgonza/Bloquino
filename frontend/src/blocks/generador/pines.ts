// Pines que chocan en el último programa generado: el mismo para dos cosas, o
// brillo en uno cuyo temporizador ocupan el servo o tone().
import { Blockly } from '../blockly';
import { gen } from './bloques';

const CON_BRILLO = ['3', '5', '6', '9', '10', '11'];
const SIN_BRILLO: Record<string, string[]> = { SERVO: ['9', '10'], SONIDO: ['3', '11'] };

const decir = (clave: string, ...datos: string[]) =>
  datos.reduce((t, d, i) => t.replace(`%${i + 1}`, d), Blockly.Msg[clave]);

/** El aviso de cada bloque con un choque. */
export function choques() {
  const { usos } = gen.ctx;
  const avisos = new Map<Blockly.Block, string>();
  const avisar = (b: Blockly.Block, texto: string) => {
    const antes = avisos.get(b);
    if (!antes?.includes(texto)) avisos.set(b, antes ? `${antes}\n${texto}` : texto);
  };
  const culpables = Object.keys(SIN_BRILLO).filter((c) => usos.some((u) => u.uso === c));
  const libres = CON_BRILLO.filter(
    (p) => !culpables.some((c) => SIN_BRILLO[c].includes(p)) && !usos.some((u) => u.pin === p),
  );
  for (const { bloque, pin, uso, brillo } of usos) {
    const otro = usos.find((u) => u.pin === pin && u.uso !== uso);
    if (otro) avisar(bloque, decir('AB_PIN_REPETIDO', pin, Blockly.Msg[`AB_USO_${otro.uso.split(':')[0]}`]));
    const culpable = brillo && culpables.find((c) => SIN_BRILLO[c].includes(pin));
    if (culpable)
      avisar(
        bloque,
        decir('AB_SIN_BRILLO', Blockly.Msg[`AB_USO_${culpable}`], pin) +
          ' ' +
          (libres.length ? decir('AB_BRILLO_EN', libres.join(', ')) : Blockly.Msg.AB_BRILLO_NINGUNO),
      );
  }
  return avisos;
}
