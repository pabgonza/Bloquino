// ¿Esta versión puede abrir este bloques.json? Se prueba en un área de trabajo
// sin pantalla. Trae Blockly: se importa con import(), como el panel.
import { Blockly } from './blockly';
import './catalogo';

type Bloque = { type: string; inputs?: Record<string, Conexion>; next?: Conexion };
type Conexion = { block?: Bloque; shadow?: Bloque };

/** El tipo de un bloque y los de todos los que cuelgan de él. */
const tipos = (b?: Bloque): string[] =>
  b
    ? [
        b.type,
        ...[...Object.values(b.inputs ?? {}), b.next].flatMap((c) => [...tipos(c?.block), ...tipos(c?.shadow)]),
      ]
    : [];

export function revisarBloques(contenido: string): 'ok' | 'danado' | 'masNuevo' {
  const ws = new Blockly.Workspace();
  Blockly.Events.disable();
  try {
    const json = JSON.parse(contenido);
    if (((json.blocks?.blocks ?? []) as Bloque[]).flatMap(tipos).some((t) => t && !Blockly.Blocks[t])) return 'masNuevo';
    Blockly.serialization.workspaces.load(json, ws);
    return 'ok';
  } catch {
    return 'danado';
  } finally {
    Blockly.Events.enable();
    ws.dispose();
  }
}
