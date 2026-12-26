// @vitest-environment jsdom
// En la página del alumno, el servo y el buzzer solo funcionan conectados por
// completo: directo, por la protoboard o por los contactos de un botón que
// están siempre unidos. Y un cambio en un cable lejano cambia la respuesta.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, expect, it, vi } from 'vitest';
import { llegaA } from '../bloquino/alimentacion';
import { PartSimulationRegistry } from '../simulation/parts/PartSimulationRegistry';
import '../simulation/parts/ComplexParts';
import { traceDetailed } from '../simulation/PinTrace';
import { useSimulatorStore } from '../store/useSimulatorStore';

const UNO = 'arduino-uno';
type Cable = [string, string];

function circuito(piezas: Record<string, string>, cables: Cable[]) {
  useSimulatorStore.setState({ boards: [], components: [], wires: [] } as never);
  useSimulatorStore.getState().addBoard(UNO as never, 0, 0, UNO);
  const punta = (t: string) => {
    const [componentId, pinName] = t.split(':');
    return { componentId, pinName, x: 0, y: 0 };
  };
  useSimulatorStore.setState({
    components: Object.entries(piezas).map(([id, metadataId]) => ({ id, metadataId, x: 0, y: 0, properties: {} })),
    wires: cables.map(([a, b], i) => ({ id: `c${i}`, waypoints: [], color: '#000', start: punta(a), end: punta(b) })),
  } as never);
}

const pinDe = (id: string) => (pin: string) => traceDetailed(useSimulatorStore.getState(), id, pin).arduinoPin;

/** Engancha la pieza y dice en qué pines quedó escuchando. */
function escucha(tipo: string, extra = {}) {
  const pines: number[] = [];
  const oir = (pin: number) => (pines.push(pin), () => {});
  const raf = vi.spyOn(globalThis, 'requestAnimationFrame');
  const sim = { getCurrentCycles: () => 0, isRunning: () => true, cpu: { data: new Uint8Array(512), cycles: 0 }, pinManager: { onPinChange: oir, onPwmChange: () => () => {} } };
  const quitar = PartSimulationRegistry.get(tipo)!.attachEvents!(
    Object.assign(document.createElement('div'), extra) as never, sim as never, pinDe(tipo), tipo,
  );
  quitar();
  expect(raf).not.toHaveBeenCalled(); // no lee el Timer1 a falta de cable
  raf.mockRestore();
  return pines;
}

beforeEach(() => {
  document.body.innerHTML = '<div class="bq-pagina"></div>';
});

const SERVO: Cable[] = [['servo:PWM', `${UNO}:9`], ['servo:V+', `${UNO}:5V`], ['servo:GND', `${UNO}:GND.1`]];

it('servo: se mueve con sus tres cables', () => {
  circuito({ servo: 'servo' }, SERVO);
  expect(escucha('servo')).toEqual([9]);
});

it.each([
  ['sin 5 V', SERVO.filter((_, i) => i !== 1)],
  ['sin GND', SERVO.filter((_, i) => i !== 2)],
  ['sin señal', SERVO.slice(1)],
  ['con la alimentación al revés', [SERVO[0], ['servo:V+', `${UNO}:GND.1`], ['servo:GND', `${UNO}:5V`]] as Cable[]],
])('servo %s: no se mueve', (_, cables) => {
  circuito({ servo: 'servo' }, cables);
  expect(escucha('servo')).toEqual([]);
});

it('servo por la protoboard: mover el cable de la placa cambia el pin', () => {
  const conPin = (pin: number): Cable[] => [
    ['servo:PWM', 'pb:10t.a'], ['pb:10t.e', `${UNO}:${pin}`],
    ['servo:V+', 'pb:bp.3'], ['pb:bp.9', `${UNO}:5V`],
    ['servo:GND', 'pb:bn.3'], ['pb:bn.9', `${UNO}:GND.1`],
  ];
  circuito({ servo: 'servo', pb: 'breadboard' }, conPin(9));
  expect(escucha('servo')).toEqual([9]);
  circuito({ servo: 'servo', pb: 'breadboard' }, conPin(10));
  expect(escucha('servo')).toEqual([10]);
});

it('buzzer: suena con las dos patitas y calla con una suelta', () => {
  circuito({ buzzer: 'buzzer' }, [['buzzer:1', `${UNO}:8`], ['buzzer:2', `${UNO}:GND.1`]]);
  expect(escucha('buzzer')).toEqual([8]);
  circuito({ buzzer: 'buzzer' }, [['buzzer:2', `${UNO}:8`], ['buzzer:1', `${UNO}:GND.1`]]);
  expect(escucha('buzzer')).toEqual([8]);
  circuito({ buzzer: 'buzzer' }, [['buzzer:1', `${UNO}:8`]]);
  expect(escucha('buzzer')).toEqual([]);
});

it('con la pestaña oculta el audio se congela, y sigue al volver', () => {
  const audio = { state: 'running', suspend: vi.fn(), resume: vi.fn(), close: vi.fn() };
  vi.stubGlobal('AudioContext', function () {
    return audio;
  });
  circuito({ buzzer: 'buzzer' }, [['buzzer:1', `${UNO}:8`], ['buzzer:2', `${UNO}:GND.1`]]);
  const sim = { cpu: { data: new Uint8Array(512), cycles: 0 }, pinManager: { onPinChange: () => () => {}, onPwmChange: () => () => {} } };
  const quitar = PartSimulationRegistry.get('buzzer')!.attachEvents!(
    document.createElement('div'), sim as never, pinDe('buzzer'), 'buzzer',
  );
  const oculta = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(audio.suspend).toHaveBeenCalledOnce();
  oculta.mockReturnValue(false);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(audio.resume).toHaveBeenCalledOnce();
  quitar();
  oculta.mockRestore();
  vi.unstubAllGlobals();
});

it('un botón une sus dos patitas de un lado, no las de lados distintos', () => {
  const porBoton = (salida: string): Cable[] => [
    ['buzzer:2', `${UNO}:3`], ['buzzer:1', 'boton:1.r'], [`boton:${salida}`, `${UNO}:GND.1`],
  ];
  circuito({ buzzer: 'buzzer', boton: 'pushbutton' }, porBoton('1.l'));
  expect(escucha('buzzer')).toEqual([3]);
  circuito({ buzzer: 'buzzer', boton: 'pushbutton' }, porBoton('2.l'));
  expect(escucha('buzzer')).toEqual([]);
});

it('fuera de la página del alumno no se exige alimentación', () => {
  document.body.innerHTML = '';
  circuito({ servo: 'servo' }, [SERVO[0]]);
  expect(escucha('servo')).toEqual([9]);
});

it.each([['04-rockola'], ['05-perilla-magica'], ['06-barrera'], ['11-reflejos'], ['15-latido']])(
  '%s: su servo y su buzzer están bien alimentados',
  (nombre) => {
    const p = JSON.parse(readFileSync(path.resolve(__dirname, `../../public/ejemplos/${nombre}.bloquino`), 'utf8'));
    useSimulatorStore.setState({ boards: p.boards, components: p.components, wires: p.wires } as never);
    for (const c of p.components) {
      if (c.metadataId === 'servo')
        expect([llegaA('5V', c.id, 'V+'), llegaA('GND', c.id, 'GND')]).toEqual([true, true]);
      if (c.metadataId === 'buzzer')
        expect(['1', '2'].filter((pin) => llegaA('GND', c.id, pin))).toHaveLength(1);
    }
  },
);
