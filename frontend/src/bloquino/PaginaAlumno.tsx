// Página del alumno: lienzo al centro, paleta de componentes o panel de
// programa a la derecha y tres botones arriba. Monta los componentes de
// Velxio sin editarlos; lo que el alumno no necesita simplemente no se monta.
import { useEffect, useRef, useState } from 'react';
import { SimulatorCanvas } from '../components/simulator/SimulatorCanvas';
import { EditorToolbar } from '../components/editor/EditorToolbar';
import { CompileProgressCard } from '../components/editor/CompileProgressCard';
import { runEditorCommand } from '../lib/editorCommands';
import { startSimulation } from '../simulation/spice/start';
import { getBoardSimulator, useSimulatorStore } from '../store/useSimulatorStore';
import { useCompileLogsStore } from '../store/useCompileLogsStore';
import textos from '../i18n/locales/es/bloquino.json';
import { cargarALaPlaca, useCarga } from './flash/cargar';
import { useOcupado } from './ocupado';
import { PaletaComponentes } from './PaletaComponentes';
import { PanelPrograma } from './PanelPrograma';
import { numerar } from './placas';
import {
  abrir,
  apartado,
  autoguardar,
  descargar,
  descartar,
  nombreProyecto,
  olvidarApartado,
  restaurar,
  type Guardado,
} from './proyecto';
import { PantallaRescate } from './Rescate';
import { resaltarTiras } from './tiras';
import './alumno.css';

const VELXIO = 'https://github.com/davidmonterocrespo24/velxio';
const FUENTE = 'https://github.com/pabgonza/Bloquino';
const ANCHO_PALETA = 280;
const CADA = 2000; // ms entre dos medidas de la velocidad de la simulación

export function PaginaAlumno() {
  const [codigoAbierto, setCodigoAbierto] = useState(false);
  const [anchoPrograma, setAnchoPrograma] = useState(() => Math.round(window.innerWidth * 0.5));
  // La cabecera del lienzo de Velxio (selector de placa, Serial, Scope, Add)
  // se "portaliza" a esta ranura, que no se muestra.
  const [ranura, setRanura] = useState<HTMLDivElement | null>(null);
  const corriendo = useSimulatorStore((s) => s.boards.some((b) => b.running));
  const placas = useSimulatorStore((s) => s.boards.length);
  // Sin placas, Iniciar y Cargar solo avisan.
  const conPlacas = (hacer: () => void) => () => (placas ? hacer() : window.alert(textos.sinPlacas));
  const logs = useCompileLogsStore((s) => s.logs);
  const setLogs = useCompileLogsStore((s) => s.setLogs);
  // Los problemas del circuito ('circuit-check') ya los muestra el diálogo de
  // revisión de Velxio: aquí solo van los del programa.
  const errores = logs.filter((l) => l.type === 'error' && l.target?.id !== 'circuit-check');
  const [erroresVistos, setErroresVistos] = useState(logs);
  const [guardado, setGuardado] = useState<Guardado>('guardado');
  const carga = useCarga((s) => s.carga);
  const nombrePlaca = useCarga((s) => s.nombre);
  const cargando = !!carga && carga.fase !== 'lista' && carga.fase !== 'error';
  // Compilando, revisando el circuito o cargando: no empieza otra cosa.
  const ocupado = useOcupado((s) => s.ocupado);
  const selector = useRef<HTMLInputElement>(null);
  // Proyectos cargados hasta ahora. El lienzo se monta cuando ya hay uno y se
  // vuelve a montar al abrir un archivo: Velxio encuadra el circuito al montarse.
  const [cargas, setCargas] = useState(0);
  const [sinConexion, setSinConexion] = useState(false);
  const [aparte, setAparte] = useState<string | null>(null);
  const [aparteOculto, setAparteOculto] = useState(false);
  const pedirDescarga = () => {
    const nombre = window.prompt(textos.nombreArchivo, nombreProyecto())?.trim();
    if (nombre) descargar(nombre);
  };

  // Proyecto guardado en el navegador: se restaura y, desde ahí, se guarda solo.
  useEffect(() => {
    let parar: (() => void) | undefined;
    let montada = true;
    void restaurar().then((listo) => {
      if (!montada) return;
      if (!listo) return setSinConexion(true);
      setAparte(apartado());
      parar = autoguardar(setGuardado);
      setCargas(1);
    });
    return () => {
      montada = false;
      parar?.();
    };
  }, []);

  // Un computador lento simula menos tiempo del que pasa: `esperar 1 segundo`
  // dura más. Se avisa tras dos medidas seguidas bajo el 80 % del reloj.
  const [lento, setLento] = useState(false);
  useEffect(() => {
    if (!corriendo) return;
    const medir = () => ({
      reloj: performance.now(),
      placas: useSimulatorStore
        .getState()
        .boards.filter((b) => b.running)
        .map((b) => {
          const sim = getBoardSimulator(b.id) as { getCurrentCycles?: () => number } | undefined;
          return { id: b.id, ms: (sim?.getCurrentCycles?.() ?? 0) / 16_000 };
        }),
    });
    let antes = medir();
    let lentas = 0;
    // Con la pestaña oculta la simulación se detiene: esa medida no cuenta.
    let oculta = false;
    const alOcultar = () => (oculta = true);
    document.addEventListener('visibilitychange', alOcultar);
    const reloj = setInterval(() => {
      const ahora = medir();
      const avances = ahora.placas.flatMap(({ id, ms }) => {
        const previa = antes.placas.find((p) => p.id === id);
        return previa && ms >= previa.ms ? [(ms - previa.ms) / (ahora.reloj - antes.reloj)] : [];
      });
      if (!oculta && avances.length) {
        lentas = Math.min(...avances) < 0.8 ? lentas + 1 : 0;
        setLento(lentas >= 2);
      }
      oculta = document.hidden;
      antes = ahora;
    }, CADA);
    return () => {
      clearInterval(reloj);
      document.removeEventListener('visibilitychange', alOcultar);
      setLento(false);
    };
  }, [corriendo]);

  // Lo que el lienzo necesita de la página de Velxio: la simulación eléctrica
  // y deshacer / rehacer con el teclado.
  useEffect(() => startSimulation(), []);
  // Cada placa nueva, pegada o abierta recibe su número.
  useEffect(() => {
    numerar();
    return useSimulatorStore.subscribe((s, antes) => {
      if (s.boards !== antes.boards) numerar();
    });
  }, []);
  const lienzo = useRef<HTMLElement>(null);
  useEffect(() => resaltarTiras(lienzo.current!), []);
  useEffect(() => {
    document.title = textos.marca;
    const alTeclear = (e: KeyboardEvent) => {
      const destino = e.target as HTMLElement | null;
      if (
        destino &&
        (/^(INPUT|TEXTAREA|SELECT)$/.test(destino.tagName) || destino.isContentEditable)
      )
        return;
      // En el panel de programa, Ctrl+Z deshace bloques, no el circuito.
      if (e.composedPath().some((n) => (n as HTMLElement).classList?.contains('bq-programa'))) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const tecla = e.key.toLowerCase();
      const sim = useSimulatorStore.getState();
      // Con la simulación corriendo el circuito no se cambia, tampoco así.
      if (sim.boards.some((b) => b.running)) return;
      if (tecla === 'z' && !e.shiftKey) sim.undo();
      else if (tecla === 'y' || (tecla === 'z' && e.shiftKey)) sim.redo();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, []);

  // Divisor entre el lienzo y el panel de programa.
  const arrastre = useRef<(e: PointerEvent) => void>(undefined);
  const empezarArrastre = (e: React.PointerEvent) => {
    e.preventDefault();
    arrastre.current = (ev) =>
      setAnchoPrograma(
        Math.min(window.innerWidth * 0.7, Math.max(420, window.innerWidth - ev.clientX)),
      );
    const soltar = () => {
      window.removeEventListener('pointermove', arrastre.current!);
      window.removeEventListener('pointerup', soltar);
    };
    window.addEventListener('pointermove', arrastre.current);
    window.addEventListener('pointerup', soltar);
  };

  return (
    <div className="bq-pagina">
      <header className="bq-barra">
        <span className="bq-marca">{textos.marca}</span>
        <a className="bq-credito" href={VELXIO} target="_blank" rel="noreferrer">
          {textos.credito}
        </a>
        <a className="bq-credito" href={FUENTE} target="_blank" rel="noreferrer">
          {textos.codigoFuente}
        </a>
        <button
          className="bq-boton bq-boton-menor"
          // Lo guardado es de la otra pestaña: no se borra desde aquí.
          disabled={guardado === 'otraPestana'}
          onClick={() => {
            if (!window.confirm(textos.avisoNuevo)) return;
            descartar();
            window.location.reload();
          }}
        >
          {textos.nuevo}
        </button>
        <button
          className="bq-boton bq-boton-menor"
          // Esta pestaña ya no guarda: lo que se abriera aquí se perdería.
          disabled={guardado === 'otraPestana'}
          onClick={() => selector.current!.click()}
        >
          {textos.abrir}
        </button>
        <input
          ref={selector}
          type="file"
          accept=".bloquino,.vlx"
          hidden
          onChange={(e) => {
            const archivo = e.target.files?.[0];
            e.target.value = '';
            if (archivo && window.confirm(textos.avisoAbrir))
              abrir(archivo).then(
                () => setCargas((n) => n + 1),
                (error: Error) => window.alert(error.message),
              );
          }}
        />
        <button
          className="bq-boton bq-boton-menor"
          onClick={pedirDescarga}
        >
          {textos.descargar}
        </button>
        <span className={`bq-guardado bq-guardado-${guardado}`} role="status">
          {textos.guardado[guardado]}
        </span>
        <span className="bq-espacio" />
        <button
          className={codigoAbierto ? 'bq-boton bq-boton-activo' : 'bq-boton'}
          aria-pressed={codigoAbierto}
          onClick={() => setCodigoAbierto((abierto) => !abierto)}
        >
          {textos.codigo}
        </button>
        <button
          className={corriendo ? 'bq-boton bq-boton-detener' : 'bq-boton bq-boton-iniciar'}
          disabled={ocupado && !corriendo}
          onClick={
            corriendo
              ? () => runEditorCommand('sim.stop')
              : conPlacas(() => runEditorCommand(placas > 1 ? 'sim.runAll' : 'sim.run'))
          }
        >
          {corriendo ? textos.detener : textos.iniciar}
        </button>
        <button
          className="bq-boton"
          disabled={ocupado}
          onClick={conPlacas(() => void cargarALaPlaca())}
        >
          {cargando ? textos.carga.cargando : textos.cargar}
        </button>
      </header>

      <div className="bq-cuerpo">
        <main
          className="bq-lienzo"
          ref={lienzo}
          // Al volver al circuito, el teclado deja de ser de los bloques.
          onPointerDownCapture={() => (document.activeElement as HTMLElement | null)?.blur?.()}
        >
          {sinConexion && <PantallaRescate sinConexion />}
          {guardado === 'otraPestana' && (
            <div className="bq-aviso" role="alert">
              <p>{textos.otraPestana.texto}</p>
              <button onClick={() => window.location.reload()}>{textos.otraPestana.traer}</button>
              <button onClick={pedirDescarga}>{textos.otraPestana.descargar}</button>
            </div>
          )}
          {aparte && !aparteOculto && (
            <div className="bq-aviso" role="alert">
              <p>{textos.aparte.texto}</p>
              <button onClick={() => descargar(textos.nombreRescate, aparte)}>{textos.aparte.descargar}</button>
              <button
                onClick={() => {
                  if (!window.confirm(textos.aparte.avisoOlvidar)) return;
                  olvidarApartado();
                  setAparte(null);
                }}
              >
                {textos.aparte.olvidar}
              </button>
              <button onClick={() => setAparteOculto(true)}>{textos.cerrar}</button>
            </div>
          )}
          {ranura && cargas > 0 && <SimulatorCanvas key={cargas} headerSlot={ranura} />}
          <CompileProgressCard />
          {lento && (
            <div className="bq-lento" role="status">
              {textos.simulacionLenta}
            </div>
          )}
          {carga && (
            <div className={`bq-carga bq-carga-${carga.fase}`} role="status">
              {!cargando && (
                <button onClick={() => useCarga.setState({ carga: null })}>{textos.cerrar}</button>
              )}
              <strong>
                {nombrePlaca && `${nombrePlaca}: `}
                {textos.carga.fases[carga.fase]}
              </strong>
              {'pct' in carga && <progress max={100} value={carga.pct} />}
              {carga.fase === 'error' && <p>{carga.mensaje}</p>}
              {carga.fase === 'error' && carga.enlace && <a href={carga.enlace}>{carga.enlace}</a>}
              {carga.fase === 'error' && carga.detalle && <pre>{carga.detalle}</pre>}
            </div>
          )}
          {errores.length > 0 && erroresVistos !== logs && (
            <div className="bq-error" role="alert">
              <strong>
                {errores.at(-1)!.message === textos.sinServidor ? textos.sinConexion : textos.errorCompilar}
              </strong>
              <button onClick={() => setErroresVistos(logs)}>{textos.cerrar}</button>
              <pre>{errores.map((l) => l.message).join('\n')}</pre>
            </div>
          )}
        </main>
        {codigoAbierto && <div className="bq-divisor" onPointerDown={empezarArrastre} />}
        <aside
          className="bq-lateral"
          style={{ width: codigoAbierto ? anchoPrograma : ANCHO_PALETA }}
        >
          {codigoAbierto ? <PanelPrograma /> : <PaletaComponentes deshabilitada={corriendo} />}
        </aside>
      </div>

      {/* Fuera de la vista, no oculto: sus diálogos de posición fija (revisión
          del circuito) tienen que seguir viéndose. Aporta compilar y simular. */}
      <div className="bq-fuera-de-vista" aria-hidden>
        <div ref={setRanura} />
        <EditorToolbar
          consoleOpen={false}
          setConsoleOpen={() => {}}
          compileLogs={logs}
          setCompileLogs={setLogs}
        />
      </div>
    </div>
  );
}
