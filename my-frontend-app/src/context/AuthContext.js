// Importaciones necesarias para el contexto de autenticación
import React, { createContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";

// Crear el contexto de autenticación que será compartido en toda la app
export const AuthContext = createContext();

// Componente proveedor que envuelve la aplicación y maneja el estado de autenticación
export const AuthProvider = ({ children }) => {
  // Estados del componente
  const [user, setUser] = useState(null);      // Datos del usuario decodificado del JWT
  const [token, setToken] = useState(null);    // Token JWT actual almacenado
  const [loading, setLoading] = useState(true); // Estado de carga para la verificación inicial
  
  // Hook para navegación programática entre rutas
  const navigate = useNavigate();

  // Efecto que se ejecuta al montar el componente para verificar si hay una sesión activa
  useEffect(() => {
    // Intentar recuperar el token del localStorage
    const storedToken = localStorage.getItem("token");

    // Si existe un token almacenado, verificarlo
    if (storedToken) {
      try {
        // Decodificar el token JWT para extraer la información del usuario
        const decodedToken = jwtDecode(storedToken);

        // Verificar si el token no ha expirado
        // exp viene en segundos, Date.now() en milisegundos, por eso se multiplica por 1000
        if (decodedToken.exp * 1000 > Date.now()) {
          // Token válido: establecer usuario y token en el estado
          setUser(decodedToken);
          setToken(storedToken);
        } else {
          // Token expirado: eliminarlo del localStorage
          localStorage.removeItem("token");
        }
      } catch (error) {
        // Token inválido o corrupto: logear error y eliminarlo
        console.error("Token inválido:", error);
        localStorage.removeItem("token");
      }
    }

    // Finalizar el estado de carga
    setLoading(false);
  }, []); // Array vacío significa que solo se ejecuta al montar el componente

  // Función para manejar el inicio de sesión
  const login = (token) => {
    // Validar que se proporcione un token
    if (!token) {
      console.error("No se proporcionó token");
      return;
    }

    // Almacenar el token en localStorage para persistencia
    localStorage.setItem("token", token);

    try {
      // Decodificar el token para obtener información del usuario
      const decodedToken = jwtDecode(token);

      // Actualizar el estado con los datos del usuario y token
      setUser(decodedToken);
      setToken(token);

      // Redirigir según el rol del usuario
      if (decodedToken.role === "admin") {
        navigate("/homeadmin"); // Panel de administrador
      } else {
        navigate("/home");      // Panel de usuario normal
      }
    } catch (error) {
      // Error al decodificar: logear y limpiar token problemático
      console.error("Error al decodificar token:", error);
      localStorage.removeItem("token");
    }
  };

  // Función para manejar el cierre de sesión
  const logout = () => {
    // Eliminar token del almacenamiento local
    localStorage.removeItem("token");
    
    // Limpiar el estado del usuario y token
    setUser(null);
    setToken(null);
    
    // Redirigir a la página principal
    navigate("/");
  };

  // Mostrar pantalla de carga mientras se verifica el token inicial
  // Esto evita parpadeos y renders prematuros
  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          fontSize: "18px",
        }}
      >
        Verificando autenticación...
      </div>
    );
  }

  // Objeto que contiene todos los valores y funciones que se compartirán via contexto
  const contextValue = {
    user,                              // Datos del usuario actual
    token,                            // Token JWT actual
    login,                            // Función para iniciar sesión
    logout,                           // Función para cerrar sesión
    isAuthenticated: !!token,         // Boolean: true si hay token válido
    isAdmin: user?.role === "admin",  // Boolean: true si el usuario es admin
  };

  // Proveer el contexto a todos los componentes hijos
  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
