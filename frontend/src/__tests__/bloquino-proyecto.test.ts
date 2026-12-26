// @vitest-environment jsdom
/**
 * Proyecto del alumno (h4): guardado automático en el navegador, restauración
 * y archivo .bloquino, contra los escenarios de openspec (proyecto/autosave-local
 * y proyecto/archivo).
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ARCHIVO_BLOQUES, BLOQUES_INICIALES, esTexto, marcarTexto } from '../blocks/archivo';
import {
  abrir,
  apartado,
  autoguardar,
  descargar,
  descartar,
  restaurar,
  type Guardado,
} from '../bloquino/proyecto';
import { useEditorStore } from '../store/useEditorStore';
import { useSimulatorStore } from '../store/useSimulatorStore';
import { ComponentRegistry } from '../services/ComponentRegistry';
import { buildVlxPayload, parseVlxFile } from '../utils/vlxFile';

const CLAVE = 'bloquino-proyecto';
// El proyecto con que parte el store de Velxio: UNO, LED del pin 13 y sketch de parpadeo.
const INICIAL = JSON.stringify(buildVlxPayload());
const GRUPO = 'group-arduino-uno';

const cargar = (json: string) => useSimulatorStore.getState().loadProjectState(JSON.parse(json));
const proyecto = () => {
  const { exportedAt: _fecha, name: _nombre, ...resto } = buildVlxPayload();
  return resto;
};
const archivoDe = (nombre: string) => useEditorStore.getState().files.find((a) => a.name === nombre)!;
const agregarLed = () => {
  const sim = useSimulatorStore.getState();
  sim.setComponents([
    ...sim.components,
    { id: 'led-prueba', metadataId: 'led', x: 300, y: 80, properties: { color: 'red' } },
  ]);
};
const tieneLed = () =>
  useSimulatorStore.getState().components.some((c) => c.id === 'led-prueba');
const archivo = (contenido: unknown, nombre = 'proyecto.bloquino') =>
  new File([typeof contenido === 'string' ? contenido : JSON.stringify(contenido)], nombre);
const salir = () => window.dispatchEvent(new Event('pagehide'));

// Los nombres de las piezas llegan por la red apenas se importa la página:
// aquí, del mismo archivo.
await vi.hoisted(async () => {
  const { readFileSync } = await import('node:fs');
  const json = readFileSync(`${process.cwd()}/public/components-metadata.json`);
  globalThis.fetch = async () => new Response(json);
});
const PUBLICO = path.resolve(__dirname, '../../public');
beforeEach(() => {
  localStorage.clear();
  cargar(INICIAL);
});
afterEach(() => {
  descartar();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('guardado automático', () => {
  let estados: Guardado[];
  let parar: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
    estados = [];
    parar = autoguardar((estado) => estados.push(estado));
  });
  afterEach(() => parar());

  it('guarda un segundo después del último cambio', () => {
    agregarLed();
    expect(estados).toEqual(['guardando']);
    expect(localStorage.getItem(CLAVE)).toBeNull();
    vi.advanceTimersByTime(1000);
    expect(estados).toEqual(['guardando', 'guardado']);
    const guardado = JSON.parse(localStorage.getItem(CLAVE)!);
    expect(guardado.components.map((c: { id: string }) => c.id)).toContain('led-prueba');
  });

  it('un cambio de código también se guarda', () => {
    useEditorStore.getState().setFileContent(archivoDe('sketch.ino').id, '// otro\n');
    vi.advanceTimersByTime(1000);
    expect(JSON.parse(localStorage.getItem(CLAVE)!).fileGroups[GRUPO][0].content).toBe('// otro\n');
  });

  it('lo que cambia en el store sin cambiar el proyecto no guarda', () => {
    const sim = useSimulatorStore.getState();
    useSimulatorStore.setState({ serialOutput: 'hola', boards: [...sim.boards] });
    vi.advanceTimersByTime(5000);
    expect(estados).toEqual([]);
    expect(localStorage.getItem(CLAVE)).toBeNull();
  });

  it('al salir de la página guarda lo pendiente', () => {
    agregarLed();
    salir();
    expect(localStorage.getItem(CLAVE)).toContain('led-prueba');
    expect(estados.at(-1)).toBe('guardado');
  });

  it('con el almacenamiento bloqueado avisa y no lanza', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    agregarLed();
    vi.advanceTimersByTime(1000);
    expect(estados.at(-1)).toBe('error');
  });

  it('con cambios sin parar, igual guarda en el plazo', () => {
    for (let i = 0; i < 30; i++) {
      agregarLed();
      useSimulatorStore.setState((s) => ({ wires: [...s.wires], components: s.components.map((c) => ({ ...c, x: i })) }));
      vi.advanceTimersByTime(100);
    }
    expect(estados.filter((e) => e === 'guardado').length).toBeGreaterThanOrEqual(2);
  });

  it('con el monitor serie sin parar, guarda el cambio y no serializa en cada carácter', () => {
    const fechas = vi.spyOn(Date.prototype, 'toISOString'); // una por cada foto del proyecto
    const escribir = () =>
      useSimulatorStore.setState((s) => ({ boards: s.boards.map((b) => ({ ...b, serialOutput: b.serialOutput + 'x' })) }));
    for (let i = 0; i < 500; i++) escribir();
    expect(fechas).not.toHaveBeenCalled();
    agregarLed();
    for (let i = 0; i < 15; i++) {
      escribir();
      vi.advanceTimersByTime(100);
    }
    expect(estados).toEqual(['guardando', 'guardado']);
  });

  it('dos pestañas: la atrasada avisa y no guarda', () => {
    agregarLed();
    vi.advanceTimersByTime(1000);
    // Otra pestaña abrió el mismo proyecto y guardó encima.
    const ajeno = JSON.stringify({ ...JSON.parse(localStorage.getItem(CLAVE)!), name: 'otra', revision: 'otra' });
    localStorage.setItem(CLAVE, ajeno);
    useSimulatorStore.setState({ components: [] });
    vi.advanceTimersByTime(1000);
    expect(estados.at(-1)).toBe('otraPestana');
    agregarLed();
    vi.advanceTimersByTime(3000);
    salir();
    expect(localStorage.getItem(CLAVE)).toBe(ajeno);
  });

  it('dos pestañas: lo que cambia y vuelve a quedar igual no se escribe', () => {
    agregarLed();
    vi.advanceTimersByTime(1000);
    const antes = localStorage.getItem(CLAVE);
    const { components } = useSimulatorStore.getState();
    useSimulatorStore.setState({ components: [] });
    useSimulatorStore.setState({ components });
    vi.advanceTimersByTime(1000);
    expect(localStorage.getItem(CLAVE)).toBe(antes);
    expect(estados.at(-1)).toBe('guardado');
  });

  it('dos pestañas: se entera apenas guarda la otra', () => {
    agregarLed();
    vi.advanceTimersByTime(1000);
    const propio = localStorage.getItem(CLAVE)!;
    window.dispatchEvent(new StorageEvent('storage', { key: CLAVE, newValue: propio }));
    expect(estados.at(-1)).toBe('guardado');
    window.dispatchEvent(new StorageEvent('storage', { key: CLAVE, newValue: '{"revision":"otra"}' }));
    expect(estados.at(-1)).toBe('otraPestana');
  });

  it('tras descartar el proyecto, salir no vuelve a guardarlo', () => {
    agregarLed();
    vi.advanceTimersByTime(1000);
    agregarLed();
    descartar();
    salir();
    expect(localStorage.getItem(CLAVE)).toBeNull();
  });
});

describe('restaurar al abrir', () => {
  it('sin nada guardado queda el proyecto inicial: solo la placa, con sus bloques', async () => {
    expect(useSimulatorStore.getState().components.length).toBeGreaterThan(0); // el ejemplo de Velxio
    await restaurar();
    const { boards, components, wires } = useSimulatorStore.getState();
    expect(boards.map((b) => b.boardKind)).toEqual(['arduino-uno']);
    expect(components).toEqual([]);
    expect(wires).toEqual([]);
    expect(archivoDe(ARCHIVO_BLOQUES).content).toBe(BLOQUES_INICIALES);
  });

  it('devuelve el proyecto guardado, con su modo Texto', async () => {
    await restaurar();
    const parar = autoguardar(() => {});
    agregarLed();
    const editor = useEditorStore.getState();
    editor.setFileContent(archivoDe('sketch.ino').id, '// escrito a mano\n');
    editor.setGroupFileContent(
      GRUPO,
      archivoDe(ARCHIVO_BLOQUES).id,
      marcarTexto(BLOQUES_INICIALES, true),
    );
    parar(); // como al cerrar la página: guarda lo pendiente

    cargar(INICIAL);
    expect(tieneLed()).toBe(false);
    await restaurar();
    expect(tieneLed()).toBe(true);
    expect(archivoDe('sketch.ino').content).toBe('// escrito a mano\n');
    expect(esTexto(archivoDe(ARCHIVO_BLOQUES).content)).toBe(true);
  });

  it.each([
    ['JSON roto', '{ esto no es json'],
    ['otro JSON', '{"hola":1}'],
  ])('con %s guardado abre el proyecto inicial', async (_caso, guardado) => {
    localStorage.setItem(CLAVE, guardado);
    await expect(restaurar()).resolves.toBe(true);
    // Lo ilegible queda aparte: seguir trabajando no lo pisa.
    expect(apartado()).toBe(guardado);
    const parar = autoguardar(() => {});
    agregarLed();
    parar();
    expect(apartado()).toBe(guardado);
    expect(localStorage.getItem(CLAVE)).toContain('led-prueba');
    useSimulatorStore.setState({ components: [] });
    expect(useSimulatorStore.getState().boards.map((b) => b.boardKind)).toEqual(['arduino-uno']);
    expect(useSimulatorStore.getState().components).toEqual([]);
    expect(esTexto(archivoDe(ARCHIVO_BLOQUES).content)).toBe(false);
  });

  it('con el almacenamiento bloqueado abre el proyecto inicial', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    await expect(restaurar()).resolves.toBe(true);
    expect(useSimulatorStore.getState().boards).toHaveLength(1);
  });
});

describe('archivo de proyecto', () => {
  it('rechaza lo que no es un proyecto y deja intacto el actual', async () => {
    agregarLed();
    const antes = proyecto();
    await expect(abrir(archivo('una foto', 'foto.png'))).rejects.toThrow(
      'no es un proyecto de Bloquino',
    );
    await expect(abrir(archivo({ hola: 1 }))).rejects.toThrow('no es un proyecto de Bloquino');
    expect(proyecto()).toEqual(antes);
  });

  it('rechaza un proyecto con alguna placa que no es Arduino UNO', async () => {
    agregarLed();
    const antes = proyecto();
    const base = JSON.parse(INICIAL);
    const esp32 = { ...base.boards[0], id: 'esp32', boardKind: 'esp32' };
    await expect(abrir(archivo({ ...base, boards: [esp32] }, 'otro.vlx'))).rejects.toThrow('Arduino UNO');
    await expect(abrir(archivo({ ...base, boards: [base.boards[0], esp32] }))).rejects.toThrow('Arduino UNO');
    expect(proyecto()).toEqual(antes);
  });

  describe('lo dañado se rechaza sin tocar el proyecto en curso', () => {
    const base = () => JSON.parse(INICIAL);
    const conBloques = (contenido: unknown) => {
      const p = base();
      p.fileGroups[GRUPO].push({ name: ARCHIVO_BLOQUES, content: typeof contenido === 'string' ? contenido : JSON.stringify(contenido) });
      return p;
    };
    const suelto = (b: object) => conBloques({ blocks: { blocks: [b] } });
    const led = { id: 'l', metadataId: 'led', x: 1, y: 1, properties: {} };
    const extremo = { componentId: 'l', pinName: 'A', x: 0, y: 0 };
    it.each([
      ['pieza sin propiedades', () => ({ ...base(), components: [{ ...led, properties: undefined }] }), 'dañado'],
      ['pieza sin posición', () => ({ ...base(), components: [{ ...led, x: null }] }), 'dañado'],
      ['piezas con el mismo id', () => ({ ...base(), components: [led, led] }), 'dañado'],
      ['cable sin extremos', () => ({ ...base(), wires: [{}] }), 'dañado'],
      ['cable con puntos rotos', () => ({ ...base(), wires: [{ id: 'w', start: extremo, end: extremo, waypoints: [null] }] }), 'dañado'],
      ['placa sin archivos', () => ({ ...base(), boards: [{ id: 'arduino-uno', boardKind: 'arduino-uno', x: 0, y: 0 }] }), 'dañado'],
      ['archivo sin contenido', () => ({ ...base(), fileGroups: { [GRUPO]: [{ name: 'sketch.ino' }] } }), 'dañado'],
      ['bloques que no son JSON', () => conBloques('{ roto'), 'dañado'],
      ['bloques sin forma', () => suelto({ type: 'ab_esperar', inputs: { S: { block: { type: 7 } } } }), 'dañado|nuevo'],
      ['pieza desconocida', () => ({ ...base(), components: [{ ...led, metadataId: 'robot' }] }), 'más nuevo'],
      ['bloque desconocido', () => suelto({ type: 'ab_teletransportar' }), 'más nuevo'],
      ['bloque desconocido dentro de otro', () =>
        suelto({ type: 'ab_por_siempre', inputs: { DO: { block: { type: 'ab_esperar', next: { block: { type: 'ab_volar' } } } } } }), 'más nuevo'],
      ['formato mayor', () => ({ ...base(), version: 2 }), 'más nuevo'],
    ])('%s', async (_caso, hacer, mensaje) => {
      agregarLed();
      const antes = proyecto();
      await expect(abrir(archivo(hacer()))).rejects.toThrow(new RegExp(mensaje));
      expect(proyecto()).toEqual(antes);
      await abrir(archivo(INICIAL)); // uno sano abre a continuación
      expect(tieneLed()).toBe(false);
    });
  });

  it('sin conexión no aparta el proyecto ni lo llama más nuevo', async () => {
    localStorage.setItem(CLAVE, INICIAL);
    vi.spyOn(ComponentRegistry.getInstance(), 'isLoaded', 'get').mockReturnValue(false);
    await expect(restaurar()).resolves.toBe(false);
    expect(localStorage.getItem(CLAVE)).toBe(INICIAL);
    expect(apartado()).toBeNull();
  });

  const EJEMPLOS = path.join(PUBLICO, 'ejemplos');
  it.each(readdirSync(EJEMPLOS).filter((n) => n.endsWith('.bloquino')))('%s abre', async (nombre) => {
    await expect(abrir(archivo(readFileSync(path.join(EJEMPLOS, nombre), 'utf8')))).resolves.toBeUndefined();
  });

  it('un proyecto sin placas abre sin placas', async () => {
    await abrir(archivo({ ...JSON.parse(INICIAL), boards: [] }));
    expect(useSimulatorStore.getState().boards).toEqual([]);
  });

  it('dos placas con programas distintos van y vuelven por el archivo, con su número', async () => {
    const base = JSON.parse(INICIAL);
    const segunda = { ...base.boards[0], id: 'arduino-uno-2', activeFileGroupId: 'group-arduino-uno-2', name: 'Placa 2', x: 500 };
    base.boards[0].name = 'Placa 1';
    base.fileGroups['group-arduino-uno-2'] = [{ name: 'sketch.ino', content: '// la segunda\n' }];
    await abrir(archivo({ ...base, boards: [base.boards[0], segunda] }));
    const antes = proyecto();
    expect(antes.boards.map((b: { name?: string }) => b.name)).toEqual(['Placa 1', 'Placa 2']);
    const descargado = archivo(buildVlxPayload());
    cargar(INICIAL);
    await abrir(descargado);
    expect(proyecto()).toEqual(antes);
    expect(useEditorStore.getState().getGroupFiles('group-arduino-uno-2')[0].content).toBe('// la segunda\n');
  });

  it('un .vlx sin bloques abre en modo Texto con su código intacto', async () => {
    const vlx = JSON.parse(INICIAL);
    vlx.fileGroups[GRUPO] = [{ name: 'sketch.ino', content: '// de Velxio\n' }];
    await abrir(archivo(vlx, 'velxio.vlx'));
    expect(archivoDe('sketch.ino').content).toBe('// de Velxio\n');
    expect(esTexto(archivoDe(ARCHIVO_BLOQUES).content)).toBe(true);
  });

  it('lo descargado es un .vlx válido y vuelve a abrirse igual', async () => {
    let blob!: Blob;
    let nombreDescarga = '';
    URL.createObjectURL = (b) => ((blob = b as Blob), 'blob:prueba');
    URL.revokeObjectURL = () => {};
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      nombreDescarga = this.download;
    });

    await restaurar();
    agregarLed();
    const antes = proyecto();
    descargar('semaforo');
    expect(nombreDescarga).toBe('semaforo.bloquino');

    const descargado = new File([blob], nombreDescarga);
    expect((await parseVlxFile(descargado)).name).toBe('semaforo');
    cargar(INICIAL);
    await abrir(descargado);
    expect(proyecto()).toEqual(antes);
  });
});
