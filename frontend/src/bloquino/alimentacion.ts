// En la mesa, un servo sin 5 V o un buzzer con una patita al aire no hacen
// nada: en la página del alumno tampoco. Fuera de ella no se exige, porque
// Velxio admite pilas y fuentes que este recorrido no reconoce.
import { traceDetailed } from '../simulation/PinTrace';
import { useSimulatorStore } from '../store/useSimulatorStore';
import { esAlumno } from './seleccion';

const RIELES = { '5V': /^(5V|VIN)/, GND: /^GND/ };

/** ¿La patita `pin` llega a ese riel de una placa? */
export function llegaA(riel: keyof typeof RIELES, componente: string, pin: string) {
  if (!esAlumno()) return true;
  const { arduinoPin, railName } = traceDetailed(useSimulatorStore.getState(), componente, pin);
  return arduinoPin === -1 && RIELES[riel].test(railName ?? '');
}
