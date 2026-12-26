// Revisa un proyecto entero antes de tocar el que está en curso: uno a medias
// dejaba la página en blanco, también al recargar.
import { ARCHIVO_BLOQUES } from '../blocks/archivo';
import { ComponentRegistry } from '../services/ComponentRegistry';
import type { VlxPayload } from '../utils/vlxFile';

const FORMATO = 1; // el `version` más alto que esta página sabe leer
/** Piezas que Velxio renombró: `loadProjectState` las convierte. */
const RETIRADAS = ['ssd1306-i2c', 'ssd1306-spi'];

export type Revision =
  | { estado: 'ok'; proyecto: VlxPayload }
  | { estado: 'ajeno' | 'danado' | 'masNuevo' | 'otraPlaca' | 'sinConexion' };

const objeto = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const texto = (x: unknown): x is string => typeof x === 'string' && x !== '';
const punto = (p: unknown) => objeto(p) && Number.isFinite(p.x) && Number.isFinite(p.y);
const lista = (x: unknown, vale: (e: Record<string, unknown>) => boolean): x is Record<string, unknown>[] =>
  Array.isArray(x) && x.every((e) => objeto(e) && vale(e));
const sinRepetir = (x: { id?: unknown }[]) => new Set(x.map((e) => e.id)).size === x.length;
const extremo = (e: unknown) => punto(e) && texto((e as { componentId?: unknown }).componentId) && texto((e as { pinName?: unknown }).pinName);

export async function revisarProyecto(contenido: string): Promise<Revision> {
  let p: unknown;
  try {
    p = JSON.parse(contenido);
  } catch {
    return { estado: 'ajeno' };
  }
  if (!objeto(p) || p.format !== 'velxio-project' || typeof p.version !== 'number') return { estado: 'ajeno' };
  if (p.version > FORMATO) return { estado: 'masNuevo' };

  const { boards, components, wires, fileGroups } = p;
  if (
    !lista(boards, (b) => texto(b.id) && texto(b.boardKind) && texto(b.activeFileGroupId) && punto(b)) ||
    !lista(components, (c) => texto(c.id) && texto(c.metadataId) && objeto(c.properties) && punto(c)) ||
    !lista(
      wires,
      (w) =>
        texto(w.id) &&
        extremo(w.start) &&
        extremo(w.end) &&
        (w.waypoints === undefined || (Array.isArray(w.waypoints) && w.waypoints.every(punto))),
    ) ||
    !objeto(fileGroups) ||
    !Object.values(fileGroups).every((g) => lista(g, (a) => texto(a.name) && typeof a.content === 'string')) ||
    ![boards, components, wires].every(sinRepetir)
  )
    return { estado: 'danado' };
  if (boards.some((b) => b.boardKind !== 'arduino-uno')) return { estado: 'otraPlaca' };

  // Los nombres de las piezas y los bloques llegan por la red: si no llegan, el
  // proyecto no tiene la culpa.
  const registro = ComponentRegistry.getInstance();
  await registro.loadPromise;
  const bloques = await import('../blocks/revisar').catch(() => null);
  if (!registro.isLoaded || !bloques) return { estado: 'sinConexion' };
  const conocidas = new Set([...registro.getAllComponents().map((c) => c.id), ...RETIRADAS]);
  if (components.some((c) => !conocidas.has(c.metadataId as string))) return { estado: 'masNuevo' };
  for (const archivos of Object.values(fileGroups) as { name: string; content: string }[][])
    for (const a of archivos)
      if (a.name === ARCHIVO_BLOQUES) {
        const estado = bloques.revisarBloques(a.content);
        if (estado !== 'ok') return { estado };
      }
  return { estado: 'ok', proyecto: p as unknown as VlxPayload };
}
