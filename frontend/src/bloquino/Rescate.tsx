// Pantalla de rescate: lo que ve el alumno si la página falla al dibujar, en
// vez de quedar en blanco. También la usa una página que no terminó de llegar.
import { Component, type ReactNode } from 'react';
import textos from '../i18n/locales/es/bloquino.json';
import { apartar, descargarRescate } from './proyecto';
import './alumno.css';

const { rescate } = textos;

export const PantallaRescate = ({ sinConexion }: { sinConexion?: boolean }) => (
  <div className="bq-rescate" role="alert">
    <h1>{sinConexion ? textos.sinConexion : rescate.titulo}</h1>
    <p>{sinConexion ? rescate.sinConexion : rescate.texto}</p>
    <button className="bq-boton" onClick={descargarRescate}>
      {rescate.descargar}
    </button>
    <button className="bq-boton" onClick={() => window.location.reload()}>
      {rescate.recargar}
    </button>
    {!sinConexion && (
      <button
        className="bq-boton"
        onClick={() => {
          apartar();
          window.location.reload();
        }}
      >
        {rescate.empezar}
      </button>
    )}
  </div>
);

export class Rescate extends Component<{ children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false };
  static getDerivedStateFromError = () => ({ fallo: true });
  componentDidCatch(error: unknown) {
    console.error('[bloquino] la página falló:', error);
  }
  render() {
    return this.state.fallo ? <PantallaRescate /> : this.props.children;
  }
}
