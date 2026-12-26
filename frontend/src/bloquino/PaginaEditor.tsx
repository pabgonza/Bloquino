// Ruta del editor. Siempre en español (`/es/editor`, que es como Velxio activa
// un idioma). Modo profe: el editor completo de Velxio. Modo alumno: la página
// de Bloquino.
import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { EditorPage } from '../pages/EditorPage';
import textos from '../i18n/locales/es/bloquino.json';
import './componentes/Dht11Element';
import './componentes/dht11';
import './componentes/control';
import './componentes/display';
import { leerModo } from './modo';
import { PaginaAlumno } from './PaginaAlumno';
import { Rescate } from './Rescate';

export function PaginaEditor() {
  const { pathname, search } = useLocation();
  const [modo] = useState(() => leerModo(search));
  // Después de EditorPage, que pone el título de Velxio.
  useEffect(() => {
    document.title = textos.marca;
  });
  if (!pathname.startsWith('/es/')) return <Navigate to={`/es/editor${search}`} replace />;
  if (modo === 'profe') return <EditorPage />;
  return (
    <Rescate>
      <PaginaAlumno />
    </Rescate>
  );
}
