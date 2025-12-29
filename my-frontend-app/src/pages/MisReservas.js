// Importaciones necesarias para el componente de gestión de reservas
import React, { useState, useEffect, useContext, useCallback } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import '../css/GestionEventos.css'; // Reutilizamos los estilos

const MisReservas = () => {
  // Extraer datos del contexto de autenticación
  const { user, isAuthenticated, logout } = useContext(AuthContext);
  
  // Estados del componente
  const [reservas, setReservas] = useState([]);              // Lista de reservas del usuario
  const [loading, setLoading] = useState(true);             // Estado de carga
  const [activeTab, setActiveTab] = useState('activas');    // Pestaña activa: 'activas' o 'historial'
  
  // Hook para navegación programática
  const navigate = useNavigate();

  // Función memoizada para cargar reservas según la pestaña activa
  const cargarReservas = useCallback(async () => {
    try {
      setLoading(true);
      
      // Obtener token del localStorage para autenticación
      const token = localStorage.getItem('token');
      
      // Verificar token antes de proceder
      if (!token) {
        navigate('/login');
        return;
      }

      // Determinar endpoint según la pestaña activa
      // - activas: solo reservas no canceladas de eventos futuros
      // - historial: todas las reservas (pasadas, canceladas, etc.)
      const endpoint = activeTab === 'activas' 
        ? 'http://localhost:3000/api/reservations/active'
        : 'http://localhost:3000/api/reservations/history';

      // Realizar petición GET para obtener reservas del usuario
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      // Manejar token expirado o inválido
      if (response.status === 401) {
        localStorage.removeItem('token');  // Limpiar token inválido
        navigate('/login');
        return;
      }

      if (response.ok) {
        // Procesar respuesta exitosa
        const data = await response.json();
        setReservas(data);
      } else {
        console.error('Error al cargar reservas');
      }
    } catch (error) {
      // Manejar errores de red
      console.error('Error:', error);
    } finally {
      // Finalizar estado de carga independientemente del resultado
      setLoading(false);
    }
  }, [activeTab, navigate]); // Dependencias: recarga cuando cambia pestaña o navegación

  // Efecto para cargar reservas cuando cambie la autenticación o datos relevantes
  useEffect(() => {
    // Verificar autenticación antes de cargar datos
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    cargarReservas();
  }, [isAuthenticated, navigate, cargarReservas]);

  // Función asíncrona para cancelar una reserva específica
  const cancelarReserva = async (reservaId) => {
    // Confirmación del usuario antes de proceder
    if (!window.confirm('¿Estás seguro de que deseas cancelar esta reserva?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      
      // Realizar petición PATCH para cancelar la reserva
      const response = await fetch(`http://localhost:3000/api/reservations/${reservaId}/cancel`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        alert('Reserva cancelada exitosamente');
        cargarReservas(); // Recargar las reservas para actualizar la vista
      } else {
        // Manejar errores específicos de la cancelación
        const errorData = await response.json();
        alert(errorData.message || 'Error al cancelar la reserva');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error al cancelar la reserva');
    }
  };

  // Función para manejar cierre de sesión con confirmación
  const handleLogout = () => {
    if (window.confirm('¿Estás seguro de que quieres cerrar sesión?')) {
      logout();
      navigate('/login');
    }
  };

  // Función utilitaria para formatear fechas en formato español
  const formatearFecha = (fecha) => {
    return new Date(fecha).toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Función para determinar si una reserva puede ser anulada
  const puedeAnular = (fechaInicio) => {
    const ahora = new Date();
    const inicioEvento = new Date(fechaInicio);
    // Solo se puede anular si el evento no ha comenzado
    return inicioEvento > ahora;
  };

  // Función para determinar el estado actual de una reserva
  const getEstadoReserva = (reserva) => {
    // Primera verificación: reserva cancelada por el usuario
    if (reserva.cancelada) {
      return { texto: 'Cancelada', clase: 'status-cancelled' };
    }
    
    // Calcular fechas para determinar estado temporal
    const ahora = new Date();
    const inicioEvento = new Date(reserva.Event.fechaInicio);
    const finEvento = new Date(reserva.Event.fechaFin);
    
    // Verificaciones en orden de prioridad
    if (reserva.Event.cancelado) {
      // Evento cancelado por el organizador/admin
      return { texto: 'Evento Cancelado', clase: 'status-cancelled' };
    } else if (finEvento < ahora) {
      // Evento ya finalizado
      return { texto: 'Finalizada', clase: 'status-finished' };
    } else if (inicioEvento <= ahora && finEvento >= ahora) {
      // Evento en progreso (ya comenzó pero no ha terminado)
      return { texto: 'En Curso', clase: 'status-in-progress' };
    } else {
      // Evento futuro y activo
      return { texto: 'Activa', clase: 'status-active' };
    }
  };

  // Renderizado condicional para usuarios no autenticados
  if (!isAuthenticated) {
    return (
      <div className="loading-container">
        <p>Redirigiendo al login...</p>
      </div>
    );
  }

  return (
    <div className="explorar-eventos"> {/* Cambiamos la clase para usar los mismos estilos */}
      {/* Header igual al de ExplorarEventos */}
      <header className="header">
        <div className="header-content">
          <h1>Mis Reservas</h1>
          <div className="header-actions">
            <button 
              onClick={() => navigate(user?.role === 'admin' ? '/homeadmin' : '/homeuser')}
              className="btn btn-secondary"
            >
              Volver al Inicio
            </button>
            <button 
              onClick={() => navigate('/eventos')}
              className="btn btn-secondary"
            >
              Explorar Eventos
            </button>
            <button 
              onClick={handleLogout}
              className="btn btn-secondary"
            >
              Cerrar Sesión
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {/* Pestañas para cambiar entre reservas activas e historial */}
        <div className="tabs-section" style={{ marginBottom: '20px' }}>
          <div className="tabs-buttons" style={{ display: 'flex', gap: '10px' }}>
            <button 
              className={`tab-button ${activeTab === 'activas' ? 'active' : ''}`}
              onClick={() => setActiveTab('activas')}
              style={{
                padding: '10px 20px',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
                backgroundColor: activeTab === 'activas' ? '#007bff' : '#f8f9fa',
                color: activeTab === 'activas' ? 'white' : '#333',
                transition: 'all 0.3s ease'
              }}
            >
              Reservas Activas
            </button>
            <button 
              className={`tab-button ${activeTab === 'historial' ? 'active' : ''}`}
              onClick={() => setActiveTab('historial')}
              style={{
                padding: '10px 20px',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
                backgroundColor: activeTab === 'historial' ? '#007bff' : '#f8f9fa',
                color: activeTab === 'historial' ? 'white' : '#333',
                transition: 'all 0.3s ease'
              }}
            >
              Historial Completo
            </button>
          </div>
        </div>

        <div className="table-section">
          {loading ? (
            <div className="loading-message">Cargando reservas...</div>
          ) : (
            <>
              {reservas.length === 0 ? (
                <div className="no-events-message"> {/* Cambiamos la clase para consistencia */}
                  <p>
                    {activeTab === 'activas' 
                      ? 'No tienes reservas activas en este momento.'
                      : 'No tienes reservas en tu historial.'
                    }
                  </p>
                </div>
              ) : (
                <div className="events-table-container"> {/* Agregamos contenedor */}
                  <table className="events-table">
                    <thead className="table-header">
                      <tr>
                        <th>Evento</th>
                        <th>Espacio</th>
                        <th>Plazas Reservadas</th>
                        <th>Fecha Reserva</th>
                        <th>Fecha Evento</th>
                        <th>Estado</th>
                        <th className="actions-column">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="table-body">
                      {reservas.map((reserva) => {
                        const estado = getEstadoReserva(reserva);
                        return (
                          <tr key={reserva.id}>
                            <td>
                              <div>
                                <strong>{reserva.Event.nombre}</strong>
                                <br />
                                <small>Organizador: {reserva.Event.organizador}</small>
                                <br />
                                <small>Categoría: {reserva.Event.categoria}</small>
                              </div>
                            </td>
                            <td>
                              <div>
                                <strong>{reserva.Event.PhysicalSpace.nombre}</strong>
                                <br />
                                <small>{reserva.Event.PhysicalSpace.direccion}</small>
                              </div>
                            </td>
                            <td>{reserva.numeroPlazas}</td>
                            <td>{formatearFecha(reserva.fechaReserva)}</td>
                            <td>
                              <div>
                                <strong>Inicio:</strong> {formatearFecha(reserva.Event.fechaInicio)}
                                <br />
                                <strong>Fin:</strong> {formatearFecha(reserva.Event.fechaFin)}
                              </div>
                            </td>
                            <td>
                              <span className={`status-badge ${estado.clase}`}>
                                {estado.texto}
                              </span>
                              {reserva.cancelada && reserva.fechaCancelacion && (
                                <div style={{ fontSize: '11px', color: '#666', marginTop: '4px' }}>
                                  Cancelada: {formatearFecha(reserva.fechaCancelacion)}
                                </div>
                              )}
                            </td>
                            <td className="actions-cell">
                              <div className="actions-buttons">
                                {!reserva.cancelada && 
                                 !reserva.Event.cancelado && 
                                 puedeAnular(reserva.Event.fechaInicio) && (
                                  <button
                                    className="cancel-event-button"
                                    onClick={() => cancelarReserva(reserva.id)}
                                    title="Cancelar reserva"
                                  >
                                    Cancelar
                                  </button>
                                )}
                                {(!puedeAnular(reserva.Event.fechaInicio) && !reserva.cancelada) && (
                                  <span style={{ 
                                    fontSize: '12px', 
                                    color: '#666',
                                    fontStyle: 'italic'
                                  }}>
                                    No se puede cancelar
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <style jsx>{`
        .status-finished {
          background-color: #e9ecef;
          color: #495057;
        }
        
        .status-in-progress {
          background-color: #fff3cd;
          color: #856404;
        }
        
        .tab-button:hover {
          opacity: 0.8;
        }
        
        .tabs-section {
          border-bottom: 1px solid #dee2e6;
          padding-bottom: 10px;
          margin-bottom: 20px;
        }

        .events-table-container {
          overflow-x: auto;
        }
      `}</style>
    </div>
  );
};

export default MisReservas;