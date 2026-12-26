// @vitest-environment jsdom
/**
 * Se simula lo que está a la vista: una cosa a la vez, la huella es de lo que
 * se envió a compilar, y un servidor caído no es un error del programa.
 */
import axios from 'axios';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { deAUno, useOcupado } from '../bloquino/ocupado';
import textos from '../i18n/locales/es/bloquino.json';
import { compileCode } from '../services/compilation';
import { useEditorStore } from '../store/useEditorStore';
import { useSimulatorStore } from '../store/useSimulatorStore';
import { compileBoardForFlash, isCompiledProgramStale } from '../utils/boardCompile';

const placa = () => useSimulatorStore.getState().boards[0];
const escribir = (texto: string) => useEditorStore.getState().setCode(texto);
const HEX = ':00000001FF\n';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('cinco clics seguidos son una sola compilación', async () => {
  let soltar = () => {};
  const compilar = vi.fn(() => new Promise<void>((listo) => (soltar = listo)));
  const clics = Array.from({ length: 5 }, () => deAUno(compilar));
  expect(useOcupado.getState().ocupado).toBe(true);
  soltar();
  await Promise.all(clics);
  expect(compilar).toHaveBeenCalledTimes(1);
  expect(useOcupado.getState().ocupado).toBe(false);
});

it('un fallo no deja la página ocupada', async () => {
  await expect(deAUno(async () => Promise.reject(new Error('x')))).rejects.toThrow('x');
  expect(useOcupado.getState().ocupado).toBe(false);
});

it('lo editado durante la compilación deja el programa por compilar', async () => {
  escribir('// uno\n');
  vi.spyOn(axios, 'post').mockResolvedValue({ data: { job_id: 'a' } });
  vi.spyOn(axios, 'get').mockImplementation(async () => {
    escribir('// dos\n');
    return { data: { state: 'done', stdout: '', result: { success: true, hex_content: HEX, stdout: '', stderr: '' } } };
  });
  const compila = compileBoardForFlash(placa(), () => {});
  await vi.advanceTimersByTimeAsync(1000);
  expect(await compila).toMatchObject({ ok: true });
  expect(isCompiledProgramStale(placa())).toBe(true);
  escribir('// uno\n');
  expect(isCompiledProgramStale(placa())).toBe(false);
});

const caida = () => Object.assign(new Error('Network Error'), { isAxiosError: true });
const respuesta = (status: number, data: unknown) => Object.assign(new Error('x'), { isAxiosError: true, response: { status, data, headers: {} } });
const archivos = [{ name: 'sketch.ino', content: '' }];

it.each([
  ['sin respuesta', caida()],
  ['error del proxy', respuesta(500, '')],
])('servidor caído al empezar (%s)', async (_caso, error) => {
  vi.spyOn(axios, 'post').mockRejectedValue(error);
  await expect(compileCode(archivos)).rejects.toThrow(textos.sinServidor);
});

it('un pedido rechazado sigue siendo un resultado con su motivo', async () => {
  vi.spyOn(axios, 'post').mockRejectedValue(respuesta(422, { detail: 'Solo Arduino UNO' }));
  await expect(compileCode(archivos)).resolves.toMatchObject({ success: false, error: 'Solo Arduino UNO' });
});

it('un servidor que no termina de arrancar: se le espera poco', async () => {
  const pedir = vi.spyOn(axios, 'post').mockRejectedValue(respuesta(502, '<html>'));
  const espera = expect(compileCode(archivos)).rejects.toThrow(textos.sinServidor);
  await vi.advanceTimersByTimeAsync(25_000);
  await espera;
  expect(pedir.mock.calls.length).toBeGreaterThan(2);
});

it('servidor que cae a mitad de camino: avisa en segundos, no en minutos', async () => {
  vi.spyOn(axios, 'post').mockResolvedValue({ data: { job_id: 'a' } });
  vi.spyOn(axios, 'get').mockRejectedValue(caida());
  const espera = expect(compileCode(archivos)).rejects.toThrow(textos.sinServidor);
  await vi.advanceTimersByTimeAsync(20_000);
  await espera;
});
