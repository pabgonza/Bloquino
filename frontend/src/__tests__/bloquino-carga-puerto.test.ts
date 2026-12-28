// @vitest-environment jsdom
/**
 * Un puerto que no abre, o que se desconectó, no deja trabada a la placa: la
 * carga siguiente usa otro puerto autorizado o vuelve a preguntar.
 */
import { beforeEach, expect, it, vi } from 'vitest';
import { cargarALaPlaca, useCarga } from '../bloquino/flash/cargar';
import { useSimulatorStore } from '../store/useSimulatorStore';

const { abrir, compilar, serial, avisar } = vi.hoisted(() => {
  const avisar: { desconectado?: (e: { target: unknown }) => void } = {};
  const serial = {
    getPorts: vi.fn(),
    requestPort: vi.fn(),
    addEventListener: (_: string, f: typeof avisar.desconectado) => void (avisar.desconectado = f),
  };
  // cargar.ts escucha las desconexiones al importarse.
  Object.defineProperty(navigator, 'serial', { configurable: true, value: serial });
  return { abrir: vi.fn(), compilar: vi.fn(), serial, avisar };
});
vi.mock('../bloquino/flash/serie', () => ({ conectar: abrir }));
vi.mock('../utils/boardCompile', () => ({
  compileBoardForFlash: compilar,
  collectSketchFilesForBoard: () => [],
}));

const puerto = (nombre: string) => ({ nombre, forget: vi.fn(async () => {}) });
const usado = () => abrir.mock.lastCall![0].nombre;
const mensaje = () => (useCarga.getState().carga as { mensaje: string }).mensaje;

beforeEach(() => {
  abrir.mockReset().mockRejectedValue(new Error('no abre'));
  compilar.mockReset().mockResolvedValue({ ok: true, program: '' });
  serial.requestPort.mockReset();
  // Una placa nueva por prueba: ninguna recuerda el puerto de la anterior.
  const sim = useSimulatorStore.getState();
  sim.boards.forEach((b) => sim.removeBoard(b.id));
  sim.setActiveBoardId(sim.addBoard('arduino-uno', 0, 0, `placa-${Math.random()}`));
});

it('si el puerto no abre, la próxima vez pregunta, sin quitarle el permiso', async () => {
  const viejo = puerto('viejo');
  serial.getPorts.mockResolvedValue([viejo]);
  serial.requestPort.mockResolvedValue(puerto('elegido'));
  await cargarALaPlaca();
  expect(usado()).toBe('viejo');
  expect(mensaje()).toContain('ocupada');
  await cargarALaPlaca();
  expect(usado()).toBe('elegido');
  // Puede tenerlo abierto otra pestaña: olvidarlo le cortaría el monitor serie.
  expect(viejo.forget).not.toHaveBeenCalled();
});

it('el cable cambiado de puerto: usa el nuevo sin fallar antes', async () => {
  const viejo = puerto('viejo');
  serial.getPorts.mockResolvedValue([viejo]);
  // La primera carga recuerda el puerto y no llega a abrirlo.
  compilar.mockResolvedValueOnce({ ok: false, error: 'no compila' });
  await cargarALaPlaca();
  serial.getPorts.mockResolvedValue([puerto('nuevo')]);
  avisar.desconectado!({ target: viejo });
  await cargarALaPlaca();
  expect(abrir).toHaveBeenCalledTimes(1);
  expect(usado()).toBe('nuevo');
  expect(serial.requestPort).not.toHaveBeenCalled();
});

it('el puerto elegido a mano que ahora sí abre se vuelve a usar', async () => {
  const mismo = puerto('mismo');
  serial.getPorts.mockResolvedValue([mismo]);
  serial.requestPort.mockResolvedValue(mismo);
  await cargarALaPlaca();
  // Cerró el otro programa: lo elige de nuevo, y la grabación llega a hablarle.
  abrir.mockResolvedValue({
    reiniciar: async () => {}, vaciar: () => {}, escribir: async () => {}, cerrar: async () => {},
    leer: async () => Promise.reject(new Error('sin respuesta')),
  });
  await cargarALaPlaca();
  expect(serial.requestPort).toHaveBeenCalledTimes(1);
  expect(mensaje()).toContain('no responde');
});
