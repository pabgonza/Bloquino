// Revisión previa a simular: un display de 7 segmentos y un LED RGB son solo
// LED. Con un segmento o color y su pin común unidos a la placa sin ninguna
// resistencia en el camino, uno real se daña y le pide de más al pin. El
// verificador de Velxio solo conoce el LED suelto; esta regla la suma
// verifyFromStore.
import { buildNetlist } from '../simulation/spice/NetlistBuilder';
import type { BuildNetlistInput } from '../simulation/spice/types';
import type { CircuitWarning } from '../simulation/verify/circuitVerifier';

const DISPLAY = { patitas: /^([A-G]|DP)$/, comun: /^(COM|DIG)/, code: 'display-overcurrent', que: '7-segment display' } as const;
const SOLO_LED = {
  '7segment': DISPLAY,
  'display-4': DISPLAY,
  'rgb-led': { patitas: /^[RGB]$/, comun: /^COM/, code: 'rgb-overcurrent', que: 'RGB LED' },
} as const;

export function ledSinResistencia(input: BuildNetlistInput): CircuitWarning[] {
  // Una resistencia separa redes: un pin del display en la misma red que un
  // pin de la placa llega a ella directo.
  const pines = [...buildNetlist({ ...input, analysis: { kind: 'op' } }).pinNetMap].map(([clave, red]) => {
    const corte = clave.indexOf(':');
    return { id: clave.slice(0, corte), pin: clave.slice(corte + 1), red };
  });
  const placas = new Set(input.boards.map((b) => b.id));
  const deLaPlaca = new Set(pines.filter((p) => placas.has(p.id)).map((p) => p.red));
  return input.components.flatMap((c) => {
    const tipo = SOLO_LED[c.metadataId as keyof typeof SOLO_LED];
    if (!tipo) return [];
    const directos = pines.filter((p) => p.id === c.id && deLaPlaca.has(p.red)).map((p) => p.pin);
    if (!directos.some((p) => tipo.patitas.test(p)) || !directos.some((p) => tipo.comun.test(p))) return [];
    return {
      severity: 'error' as const,
      code: tipo.code,
      componentId: c.id,
      message: `${tipo.que} ${c.id} has no series resistors: it is made of bare LEDs. Add one resistor per LED.`,
    };
  });
}
