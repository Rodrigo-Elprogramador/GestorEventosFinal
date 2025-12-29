import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import "../css/Login.css";

const Login = () => {
  const [formData, setFormData] = useState({ 
    email: "", 
    password: "", 
    selectedRole: "user" // Agregar rol seleccionado
  });
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const { email, password, selectedRole } = formData;

  const onChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    
    try {
      // Prueba primero con /api/login en lugar de /api/auth/login
      const response = await fetch('http://localhost:3000/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        console.log('🔍 Login - Respuesta del servidor:', data);
        
        // VALIDACIÓN DE ROL: Verificar que el rol del usuario coincida con el seleccionado
        // Esta validación previene que un usuario normal acceda como admin y viceversa
        if (data.user.role !== selectedRole) {
          alert(`Error: Las credenciales no corresponden a un ${selectedRole === 'admin' ? 'administrador' : 'usuario'}`);
          return;
        }

        console.log('✅ Login - Llamando a login() con token:', data.token);
        
        // Llamar al método login del contexto para establecer sesión
        // Esto decodificará el token, establecerá el estado global y manejará la navegación
        login(data.token);
        
        // Notificar al usuario del login exitoso con su rol
        alert(`Inicio de sesión exitoso como ${data.user.role === 'admin' ? 'Administrador' : 'Usuario'}`);
        
        // NAVEGACIÓN REDUNDANTE: Este código es redundante porque la función login()
        // del contexto ya maneja la navegación automáticamente
        if (data.user.role === 'admin') {
          navigate("/homeadmin");
        } else {
          navigate("/homeuser"); // Cambiado de "/home" a "/homeuser"
        }
      } else {
        const errorData = await response.json();
        console.error('❌ Login - Error:', errorData);
        alert(errorData.message || 'Error al iniciar sesión');
      }
    } catch (error) {
      console.error('💥 Login - Error de red:', error);
      alert('Error de conexión');
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-title">
          <h1>Gestor de Eventos</h1>
          <p>Sistema de gestión integral</p>
        </div>
        
        <div className="login-box">
          <h2>Iniciar Sesión</h2>
          
          <form onSubmit={onSubmit}>
            <div className="form-group">
              <label htmlFor="selectedRole">Tipo de Usuario</label>
              <select
                className="form-control"
                id="selectedRole"
                name="selectedRole"
                value={selectedRole}
                onChange={onChange}
                required
              >
                <option value="user">Usuario</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                className="form-control"
                id="email"
                name="email"
                value={email}
                onChange={onChange}
                placeholder="Ingresa tu email"
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="password">Contraseña</label>
              <input
                type="password"
                className="form-control"
                id="password"
                name="password"
                value={password}
                onChange={onChange}
                placeholder="Ingresa tu contraseña"
                required
              />
            </div>
            
            <div className="register-link">
              <p>
                ¿Aún no tienes cuenta? <Link to="/register">Regístrate aquí</Link>
              </p>
            </div>
            
            <button type="submit" className="btn btn-primary">
              Iniciar Sesión como 
              <span className="role-indicator">
                {selectedRole === 'admin' ? 'Administrador' : 'Usuario'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;