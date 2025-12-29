// src/index.js
import React from "react";
import ReactDOM from "react-dom/client";
// Importación de estilos globales
import "./css/styles.css";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min";
// Importación de componentes principales
import App from "./App";
import reportWebVitals from "./reportWebVitals";
// Importación de proveedores de contexto
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";

// Creación del root de la aplicación React 18+
const root = ReactDOM.createRoot(document.getElementById("root"));

// Renderizado de la aplicación con proveedores anidados
root.render(
  <React.StrictMode>
    {/* Proveedor de enrutamiento para toda la aplicación */}
    <BrowserRouter>
      {/* Proveedor de contexto de autenticación global */}
      <AuthProvider>
        {/* Componente principal con todas las rutas */}
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);

// Medición de rendimiento de la aplicación (opcional)
reportWebVitals();
