import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import '../css/AdminDashboard.css';

const HomeAdmin = () => {
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleGestionEspacios = () => {
    navigate('/admin/espacios');
  };

  const handleGestionEventos = () => {
    navigate('/admin/eventos');
  };

  return (
    <div className="admin-dashboard">
      <header className="admin-header">
        <h1>Panel de Administración</h1>
        <button onClick={handleLogout} className="logout-btn">
          Cerrar Sesión
        </button>
      </header>

      <div className="admin-content">
        <div className="admin-sections">
          <div className="admin-section">
            <div className="admin-buttons">
              <button 
                className="admin-btn primary"
                onClick={handleGestionEspacios}
              >
                Gestión de Espacios
              </button>
              <button 
                className="admin-btn secondary"
                onClick={handleGestionEventos}
              >
                Gestión de Eventos
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomeAdmin;