// Compilar, simular y cargar a la placa, de a uno: con uno en curso, los otros
// no empiezan (cinco clics seguidos lanzaban cinco compilaciones).
import { create } from 'zustand';

export const useOcupado = create(() => ({ ocupado: false }));

/** Corre `hacer` si no hay nada en curso; si lo hay, no hace nada. */
export async function deAUno(hacer: () => Promise<void>) {
  if (useOcupado.getState().ocupado) return;
  useOcupado.setState({ ocupado: true });
  try {
    await hacer();
  } finally {
    useOcupado.setState({ ocupado: false });
  }
}
