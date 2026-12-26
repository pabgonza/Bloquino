// Proyecto del alumno: se guarda solo en el navegador (uno por navegador) y
// viaja como archivo .bloquino, que es el .vlx de Velxio con otra extensión.
import { ARCHIVO_BLOQUES, BLOQUES_INICIALES, marcarTexto } from '../blocks/archivo';
import { useEditorStore } from '../store/useEditorStore';
import { useSimulatorStore } from '../store/useSimulatorStore';
import type { BoardInstance } from '../types/board';
import { buildVlxBlob, buildVlxPayload } from '../utils/vlxFile';
import textos from '../i18n/locales/es/bloquino.json';
import { revisarProyecto } from './revisar';

const CLAVE = 'bloquino-proyecto';
const CLAVE_APARTE = 'bloquino-proyecto-aparte'; // el último que no se pudo abrir
const ESPERA = 1000; // ms entre un cambio y su guardado

/** `otraPestana`: lo guardado cambió desde otra pestaña y esta ya no guarda. */
export type Guardado = 'guardado' | 'guardando' | 'error' | 'otraPestana';

let nombre = textos.nombrePorDefecto;
export const nombreProyecto = () => nombre;
let pendiente: ReturnType<typeof setTimeout> | undefined;

// Sin la fecha, dos fotos del mismo proyecto son iguales.
const foto = () => JSON.stringify({ ...buildVlxPayload({ name: nombre }), exportedAt: '' });

// Cada guardado lleva una revisión: si la guardada no es la que esta pestaña
// leyó o escribió, la escribió otra.
let revision: string | undefined;
const revisionDe = (guardado: string | null): string | undefined => {
  try {
    return JSON.parse(guardado!).revision;
  } catch {
    return undefined;
  }
};

export class ProyectoIlegible extends Error {
  motivo: string;
  constructor(motivo: keyof typeof textos.noSeAbre) {
    super(textos.noSeAbre[motivo]);
    this.motivo = motivo;
  }
}

/** Reemplaza el proyecto en curso por el de un archivo .bloquino o .vlx. */
export async function abrir(archivo: Blob) {
  const revisado = await revisarProyecto(await archivo.text());
  if (revisado.estado !== 'ok') throw new ProyectoIlegible(revisado.estado);
  const { proyecto } = revisado;
  // Sin bloques, el código se escribió a mano: abre en modo Texto para que el
  // panel de bloques no lo regenere.
  for (const placa of proyecto.boards) {
    const archivos = (proyecto.fileGroups[placa.activeFileGroupId] ??= []);
    if (!archivos.some((a) => a.name === ARCHIVO_BLOQUES))
      archivos.push({ name: ARCHIVO_BLOQUES, content: marcarTexto(BLOQUES_INICIALES, true) });
  }
  nombre = proyecto.name || nombre;
  useSimulatorStore
    .getState()
    .loadProjectState({ ...proyecto, boards: proyecto.boards as unknown as BoardInstance[] });
}

/** Deja lo guardado en una clave aparte, para no perderlo ni volver a abrirlo. */
export function apartar() {
  const guardado = localStorage.getItem(CLAVE);
  if (!guardado) return;
  // Primero se quita: el navegador puede no tener lugar para las dos copias.
  localStorage.removeItem(CLAVE);
  localStorage.setItem(CLAVE_APARTE, guardado);
}

/** El último proyecto que no se pudo abrir, si se conserva. */
export function apartado() {
  try {
    return localStorage.getItem(CLAVE_APARTE);
  } catch {
    return null;
  }
}
export const olvidarApartado = () => localStorage.removeItem(CLAVE_APARTE);

/** Carga el proyecto guardado en el navegador, si lo hay. Uno que no se puede
 *  leer se aparta y queda el inicial. Falso: no llegaron las piezas o los
 *  bloques por la red, y no se tocó nada. */
export async function restaurar(): Promise<boolean> {
  let abierto = false;
  try {
    const guardado = localStorage.getItem(CLAVE);
    if (guardado) {
      revision = revisionDe(guardado);
      try {
        await abrir(new Blob([guardado]));
        abierto = true;
      } catch (error) {
        if (error instanceof ProyectoIlegible && error.motivo === 'sinConexion') return false;
        apartar();
      }
    }
  } catch {
    // Sin almacenamiento queda el proyecto inicial.
  }
  // El proyecto inicial es solo la placa: sin el LED y la resistencia de
  // ejemplo que Velxio pone en el pin 13.
  if (!abierto) useSimulatorStore.setState({ components: [], wires: [] });
  // La placa del alumno siempre tiene bloques (no hace nada si ya existen).
  const editor = useEditorStore.getState();
  if (useSimulatorStore.getState().boards.length)
    editor.addFileToGroup(editor.activeGroupId, {
      name: ARCHIVO_BLOQUES,
      content: BLOQUES_INICIALES,
    });
  return true;
}

// Lo que un proyecto guarda de cada placa. La salida serie no está: cambia en
// cada carácter, y comparar el proyecto entero cada vez frenaba la simulación.
const DE_LA_PLACA = [
  'id', 'name', 'boardKind', 'x', 'y', 'rotation', 'activeFileGroupId',
  'languageMode', 'serialBaudRate', 'sdFiles', 'libraries',
] as const;
const mismasPlacas = (a: BoardInstance[], b: BoardInstance[]) =>
  a === b || (a.length === b.length && a.every((p, i) => DE_LA_PLACA.every((k) => p[k] === b[i][k])));

/** Guarda el proyecto poco después de cada cambio y al salir de la página. */
export function autoguardar(avisar: (estado: Guardado) => void) {
  let guardada = foto();
  let ajeno = false; // otra pestaña guardó encima
  const detener = () => {
    ajeno = true;
    clearTimeout(pendiente);
    pendiente = undefined;
    avisar('otraPestana');
  };
  const guardar = () => {
    clearTimeout(pendiente);
    pendiente = undefined;
    if (ajeno) return;
    guardada = foto();
    try {
      const actual = localStorage.getItem(CLAVE);
      if (actual) {
        // Al montar el lienzo, Velxio mueve los cables y los deja donde estaban:
        // sin un cambio de verdad no se escribe, o abrir una segunda pestaña
        // bastaría para dejar atrasada a la primera.
        const { revision: actualRevision, ...proyecto } = JSON.parse(actual);
        if (JSON.stringify(proyecto) === guardada) return avisar('guardado');
        if (actualRevision !== revision) return detener();
      }
      const nueva = `${Date.now()}-${Math.random()}`;
      localStorage.setItem(CLAVE, JSON.stringify({ ...JSON.parse(guardada), revision: nueva }));
      revision = nueva;
      avisar('guardado');
    } catch {
      avisar('error');
    }
  };
  // El plazo corre desde el primer cambio: con cambios sin parar, igual guarda.
  const alCambiar = () => {
    if (ajeno || pendiente || foto() === guardada) return;
    avisar('guardando');
    pendiente = setTimeout(guardar, ESPERA);
  };
  const alGuardarOtra = (e: StorageEvent) => {
    if (e.key === CLAVE && e.newValue && revisionDe(e.newValue) !== revision) detener();
  };
  const alSalir = () => {
    if (pendiente) guardar();
  };
  // Durante la simulación los stores cambian sin que cambie el proyecto.
  const bajas = [
    useSimulatorStore.subscribe((s, antes) => {
      if (!mismasPlacas(s.boards, antes.boards) || s.components !== antes.components || s.wires !== antes.wires)
        alCambiar();
    }),
    useEditorStore.subscribe((s, antes) => {
      if (s.fileGroups !== antes.fileGroups) alCambiar();
    }),
  ];
  window.addEventListener('pagehide', alSalir);
  window.addEventListener('storage', alGuardarOtra);
  return () => {
    bajas.forEach((baja) => baja());
    window.removeEventListener('pagehide', alSalir);
    window.removeEventListener('storage', alGuardarOtra);
    alSalir();
  };
}

/** Descarga el proyecto (o `contenido`, tal cual) como `<nombre>.bloquino`. */
export function descargar(conNombre: string, contenido?: string) {
  if (!contenido) nombre = conNombre;
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(contenido ? new Blob([contenido]) : buildVlxBlob({ name: nombre }));
  enlace.download = `${conNombre}.bloquino`;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href));
}

/** Copia de rescate: lo guardado o, si no hay, lo que está en memoria. */
export function descargarRescate() {
  let guardado: string | null = null;
  try {
    guardado = localStorage.getItem(CLAVE);
  } catch {
    // Sin almacenamiento queda lo de memoria.
  }
  descargar(textos.nombreRescate, guardado ?? undefined);
}

/** Olvida el proyecto guardado; al recargar la página queda el inicial. */
export function descartar() {
  clearTimeout(pendiente);
  pendiente = undefined;
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // Sin almacenamiento no hay nada que borrar.
  }
}
