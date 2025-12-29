import React, { useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import '../css/HomeUser.css';

const HomeUser = () => {
  const { user, isAuthenticated, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
  }, [isAuthenticated, navigate]);

  const handleLogout = () => {
    if (window.confirm('¿Estás seguro de que quieres cerrar sesión?')) {
      logout();
      navigate('/login');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="loading-container">
        <p>Redirigiendo al login...</p>
      </div>
    );
  }

  return (
    <div className="home-user">
      <header className="header">
        <div className="header-content">
          <h1>Bienvenido, {user?.name || 'Usuario'}</h1>
          <div className="header-actions">
            <button 
              onClick={handleLogout}
              className="btn btn-logout"
            >
              Cerrar Sesión
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <section className="welcome-section">
          <h2>Panel de Usuario</h2>
          <p>Desde aquí puedes explorar eventos, hacer reservas y gestionar tus participaciones.</p>
        </section>

        <section className="quick-actions">
          <div className="action-cards">
            <div className="action-card" onClick={() => navigate('/eventos')}>
              <div className="card-icon">🎪</div>
              <h3>Explorar Eventos</h3>
              <p>Descubre todos los eventos disponibles y encuentra el perfecto para ti</p>
            </div>
            
            <div className="action-card" onClick={() => navigate('/mis-reservas')}>
              <div className="card-icon">📋</div>
              <h3>Mis Reservas</h3>
              <p>Gestiona y revisa todas tus reservas de eventos</p>
            </div>
            
            <div className="action-card" onClick={() => navigate('/profile')}>
              <div className="card-icon">👤</div>
              <h3>Mi Perfil</h3>
              <p>Actualiza tu información personal y preferencias</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default HomeUser;