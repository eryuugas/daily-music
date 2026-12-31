import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { ProveedorIdioma } from './i18n/Idioma.jsx';
import './estilos.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ProveedorIdioma>
      <App />
    </ProveedorIdioma>
  </React.StrictMode>,
);
