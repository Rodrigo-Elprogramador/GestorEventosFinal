import React, { useState, useEffect, useContext, useCallback } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import '../css/ExplorarEventos.css';

const ExplorarEventos = () => {
  // Extraer datos del contexto de autenticación
  const { user, isAuthenticated, logout } = useContext(AuthContext);
  
  // Hook para navegación programática
  const navigate = useNavigate();
  
  // Estados del componente para gestión de eventos y UI
  const [eventos, setEventos] = useState([]);                    // Lista completa de eventos desde API
  const [eventosFiltrados, setEventosFiltrados] = useState([]);  // Eventos después de aplicar filtros
  const [loading, setLoading] = useState(true);                  // Estado de carga inicial
  const [eventoExpandido, setEventoExpandido] = useState(null);  // ID del evento con detalles expandidos
  
  // Estados para el modal de reserva
  const [showReservaModal, setShowReservaModal] = useState(false);     // Visibilidad del modal
  const [eventoSeleccionado, setEventoSeleccionado] = useState(null);  // Evento seleccionado para reservar
  const [numeroPlazasReserva, setNumeroPlazasReserva] = useState(1);   // Cantidad de plazas a reservar
  const [reservando, setReservando] = useState(false);                 // Estado de proceso de reserva
  
  // Estado para los filtros de búsqueda
  const [filtros, setFiltros] = useState({
    nombre: '',           // Filtro por nombre del evento
    categoria: '',        // Filtro por categoría
    organizador: '',      // Filtro por organizador
    fechaInicio: '',      // Filtro por fecha mínima de inicio
    fechaFin: '',         // Filtro por fecha máxima de fin
    lugar: '',            // Filtro por lugar del evento
    plazasLibres: ''      // Filtro por número mínimo de plazas disponibles
  });

  // Función memoizada para calcular plazas disponibles de un evento
  const calcularPlazasLibres = useCallback((evento) => {
    // Si no hay reservas, todas las plazas están disponibles
    if (!evento.Reservations || evento.Reservations.length === 0) {
      return evento.numeroPlazas;
    }
    
    // Sumar plazas reservadas (excluyendo canceladas)
    const plazasReservadas = evento.Reservations.reduce((total, reserva) => {
      // Solo contar reservas activas (no canceladas)
      if (reserva.cancelada === false || reserva.cancelada === null) {
        return total + reserva.numeroPlazas;
      }
      return total;
    }, 0);
    
    // Calcular plazas libres y asegurar que no sea negativo
    const plazasLibres = evento.numeroPlazas - plazasReservadas;
    return Math.max(0, plazasLibres);
  }, []);

  // Función memoizada para aplicar todos los filtros a la lista de eventos
  const aplicarFiltros = useCallback(() => {
    let eventosFiltrados = eventos.filter(evento => {
      const plazasLibres = calcularPlazasLibres(evento);
      const fechaActual = new Date();
      const fechaInicioEvento = new Date(evento.fechaInicio);
      
      return (
        // Solo mostrar eventos futuros (que no han comenzado)
        fechaInicioEvento > fechaActual &&
        // Excluir eventos cancelados
        (!evento.cancelado && evento.cancelado !== true) &&
        // Filtros de texto (case insensitive)
        (!filtros.nombre || evento.nombre.toLowerCase().includes(filtros.nombre.toLowerCase())) &&
        (!filtros.categoria || evento.categoria.toLowerCase().includes(filtros.categoria.toLowerCase())) &&
        (!filtros.organizador || evento.organizador.toLowerCase().includes(filtros.organizador.toLowerCase())) &&
        // Filtros de fecha
        (!filtros.fechaInicio || new Date(evento.fechaInicio) >= new Date(filtros.fechaInicio)) &&
        (!filtros.fechaFin || new Date(evento.fechaFin) <= new Date(filtros.fechaFin)) &&
        // Filtro de lugar (verificando que exista PhysicalSpace)
        (!filtros.lugar || (evento.PhysicalSpace && evento.PhysicalSpace.nombre.toLowerCase().includes(filtros.lugar.toLowerCase()))) &&
        // Filtro de plazas disponibles
        (!filtros.plazasLibres || plazasLibres >= parseInt(filtros.plazasLibres))
      );
    });

    // Actualizar lista filtrada
    setEventosFiltrados(eventosFiltrados);
  }, [eventos, filtros, calcularPlazasLibres]);

  // Función memoizada para cargar eventos desde la API
  const cargarEventos = useCallback(async () => {
    try {
      // Obtener token de autenticación
      const token = localStorage.getItem('token');
      
      // Realizar petición a la API
      const response = await fetch('http://localhost:3000/api/events', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setEventos(data);
        setEventosFiltrados(data);
        
        // Actualizar evento seleccionado si existe (para mantener datos frescos)
        if (eventoSeleccionado) {
          const eventoActualizado = data.find(e => e.id === eventoSeleccionado.id);
          if (eventoActualizado) {
            setEventoSeleccionado(eventoActualizado);
          }
        }
      } else {
        console.error('Error al cargar eventos');
      }
    } catch (error) {
      console.error('Error de red:', error);
    } finally {
      // Finalizar estado de carga
      setLoading(false);
    }
  }, [eventoSeleccionado]);

  // Efecto para verificar autenticación y cargar eventos iniciales
  useEffect(() => {
    // Redirigir si no está autenticado
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    // Cargar eventos si está autenticado
    cargarEventos();
  }, [isAuthenticated, navigate, cargarEventos]);

  // Efecto para aplicar filtros cuando cambien los eventos o filtros
  useEffect(() => {
    aplicarFiltros();
  }, [aplicarFiltros]);

  // Efecto separado para actualizar evento seleccionado cuando cambien los eventos
  useEffect(() => {
    if (eventoSeleccionado && eventos.length > 0) {
      const eventoActualizado = eventos.find(e => e.id === eventoSeleccionado.id);
      if (eventoActualizado) {
        setEventoSeleccionado(eventoActualizado);
      }
    }
  }, [eventos, eventoSeleccionado]);

  // Función para manejar cambios en los filtros
  const handleFiltroChange = (campo, valor) => {
    setFiltros(prev => ({
      ...prev,
      [campo]: valor  // Actualizar solo el campo específico
    }));
  };

  // Función para limpiar todos los filtros
  const limpiarFiltros = () => {
    setFiltros({
      nombre: '',
      categoria: '',
      organizador: '',
      fechaInicio: '',
      fechaFin: '',
      lugar: '',
      plazasLibres: ''
    });
  };

  // Función para manejar cierre de sesión con confirmación
  const handleLogout = () => {
    if (window.confirm('¿Estás seguro de que quieres cerrar sesión?')) {
      logout();
      navigate('/login');
    }
  };

  // Función para expandir/contraer detalles de un evento
  const toggleDetallesEvento = (eventoId) => {
    // Si el evento ya está expandido, contraerlo; si no, expandirlo
    setEventoExpandido(eventoExpandido === eventoId ? null : eventoId);
  };

  // Función para abrir el modal de reserva
  const abrirModalReserva = (evento) => {
    setEventoSeleccionado(evento);
    setNumeroPlazasReserva(1);  // Resetear a 1 plaza por defecto
    setShowReservaModal(true);
  };

  // Función para cerrar el modal de reserva
  const cerrarModalReserva = () => {
    setShowReservaModal(false);
    setEventoSeleccionado(null);
    setNumeroPlazasReserva(1);
  };

  // Función asíncrona para realizar una reserva
  const realizarReserva = async () => {
    // Validaciones iniciales
    if (!eventoSeleccionado || numeroPlazasReserva < 1) return;

    // Verificar disponibilidad de plazas
    const plazasDisponibles = calcularPlazasLibres(eventoSeleccionado);
    if (numeroPlazasReserva > plazasDisponibles) {
      alert('No hay suficientes plazas disponibles');
      return;
    }

    // Activar estado de carga
    setReservando(true);
    
    try {
      // Obtener token y realizar petición POST
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3000/api/reservations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          eventId: eventoSeleccionado.id,
          numeroPlazas: numeroPlazasReserva
        })
      });

      if (response.ok) {
        alert('¡Reserva realizada exitosamente!');
        
        // Actualizar inmediatamente el evento seleccionado con la nueva reserva
        const eventoActualizado = { ...eventoSeleccionado };
        if (!eventoActualizado.Reservations) {
          eventoActualizado.Reservations = [];
        }
        
        // Agregar la nueva reserva al evento local
        eventoActualizado.Reservations.push({
          numeroPlazas: numeroPlazasReserva,
          cancelada: false,
          userId: user.id
        });
        
        setEventoSeleccionado(eventoActualizado);
        
        // Cerrar modal y recargar datos
        cerrarModalReserva();
        await cargarEventos();  // Recargar para actualizar toda la lista
        
      } else {
        // Manejar errores de la API
        const errorData = await response.json();
        alert(`Error al realizar la reserva: ${errorData.message}`);
      }
    } catch (error) {
      console.error('Error al realizar reserva:', error);
      alert('Error de conexión. Inténtalo de nuevo.');
    } finally {
      // Desactivar estado de carga
      setReservando(false);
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
    <div className="explorar-eventos">
      <header className="header">
        <div className="header-content">
          <h1>Explorar Eventos</h1>
          <div className="header-actions">
            <button 
              onClick={() => navigate(user?.role === 'admin' ? '/homeadmin' : '/homeuser')}
              className="btn btn-secondary"
            >
              Volver al Inicio
            </button>
            <button 
              onClick={() => navigate('/mis-reservas')}
              className="btn btn-secondary"
            >
              Mis Reservas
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
        <div className="content-layout">
          {/* Columna izquierda - Lista de eventos */}
          <section className="eventos-section">
            <h2>Todos los Eventos</h2>
            <div className="resultados-info">
              <span className="resultados-count">
                {eventosFiltrados.length} evento(s) encontrado(s)
              </span>
            </div>
            
            {loading ? (
              <div className="loading-message">
                Cargando eventos...
              </div>
            ) : eventosFiltrados.length > 0 ? (
              <div className="events-list">
                {eventosFiltrados.map(evento => {
                  const plazasLibres = calcularPlazasLibres(evento);
                  const isExpanded = eventoExpandido === evento.id;
                  
                  return (
                    <div key={evento.id} className={`event-card ${isExpanded ? 'expanded' : ''}`}>
                      <div className="event-header">
                        <h3>{evento.nombre}</h3>
                        <span className="event-category">{evento.categoria}</span>
                      </div>
                      
                      <div className="event-basic-info">
                        <p><strong>Fecha Inicio:</strong> {new Date(evento.fechaInicio).toLocaleDateString('es-ES')}</p>
                        <p><strong>Estado:</strong> 
                          <span className={`plazas-libres ${plazasLibres > 0 ? 'disponible' : 'agotado'}`}>
                            {plazasLibres > 0 ? 'Aforo disponible' : 'Aforo completo'}
                          </span>
                        </p>
                      </div>

                      {isExpanded && (
                        <div className="event-details-expanded">
                          <div className="event-details">
                            <p><strong>Organizador:</strong> {evento.organizador}</p>
                            <p><strong>Fecha Fin:</strong> {new Date(evento.fechaFin).toLocaleDateString('es-ES')}</p>
                            {evento.PhysicalSpace && (
                              <p><strong>Lugar:</strong> {evento.PhysicalSpace.nombre}</p>
                            )}
                            {evento.descripcion && (
                              <p><strong>Descripción:</strong> {evento.descripcion}</p>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="event-actions">
                        <button 
                          className="btn btn-small btn-primary"
                          onClick={() => toggleDetallesEvento(evento.id)}
                        >
                          {isExpanded ? 'Ocultar Detalles' : 'Ver Detalles'}
                        </button>
                        {calcularPlazasLibres(evento) > 0 ? (
                          <button 
                            className="btn btn-small btn-success"
                            onClick={() => abrirModalReserva(evento)}
                          >
                            Reservar
                          </button>
                        ) : (
                          <button 
                            className="btn btn-small btn-secondary"
                            disabled
                          >
                            Sin plazas
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="no-events-message">
                <p>No se encontraron eventos con los filtros aplicados.</p>
              </div>
            )}
          </section>

          {/* Columna derecha - Filtros */}
          <aside className="filtros-section">
            <h2>Filtrar Eventos</h2>
            <div className="filtros-container">
              <div className="filtro-grupo">
                <label>Nombre del Evento</label>
                <input
                  type="text"
                  placeholder="Buscar por nombre..."
                  value={filtros.nombre}
                  onChange={(e) => handleFiltroChange('nombre', e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="filtro-grupo">
                <label>Categoría</label>
                <input
                  type="text"
                  placeholder="Buscar por categoría..."
                  value={filtros.categoria}
                  onChange={(e) => handleFiltroChange('categoria', e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="filtro-grupo">
                <label>Organizador</label>
                <input
                  type="text"
                  placeholder="Buscar por organizador..."
                  value={filtros.organizador}
                  onChange={(e) => handleFiltroChange('organizador', e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="filtro-grupo">
                <label>Lugar</label>
                <input
                  type="text"
                  placeholder="Buscar por lugar..."
                  value={filtros.lugar}
                  onChange={(e) => handleFiltroChange('lugar', e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="filtro-grupo">
                <label>Fecha Desde</label>
                <input
                  type="date"
                  value={filtros.fechaInicio}
                  onChange={(e) => handleFiltroChange('fechaInicio', e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="filtro-grupo">
                <label>Fecha Hasta</label>
                <input
                  type="date"
                  value={filtros.fechaFin}
                  onChange={(e) => handleFiltroChange('fechaFin', e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="filtro-grupo">
                <label>Plazas Disponibles</label>
                <input
                  type="number"
                  placeholder="Número mínimo de plazas..."
                  value={filtros.plazasLibres}
                  onChange={(e) => handleFiltroChange('plazasLibres', e.target.value)}
                  className="form-input"
                />
                <small className="helper-text">
                  Eventos con al menos este número de plazas disponibles
                </small>
              </div>

              <div className="filtros-actions">
                <button 
                  onClick={limpiarFiltros}
                  className="btn btn-secondary btn-full"
                >
                  Limpiar Filtros
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Modal de Reserva */}
      {showReservaModal && eventoSeleccionado && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Reservar Evento</h3>
              <button 
                className="close-button"
                onClick={cerrarModalReserva}
                disabled={reservando}
              >
                ×
              </button>
            </div>
            
            <div className="modal-body">
              <div className="evento-info">
                <h4>{eventoSeleccionado.nombre}</h4>
                <p><strong>Fecha:</strong> {new Date(eventoSeleccionado.fechaInicio).toLocaleDateString('es-ES')}</p>
                <p><strong>Organizador:</strong> {eventoSeleccionado.organizador}</p>
                <p><strong>Plazas disponibles:</strong> {calcularPlazasLibres(eventoSeleccionado)} de {eventoSeleccionado.numeroPlazas}</p>
              </div>
              
              <div className="reserva-form">
                <label htmlFor="numeroPlazas">Número de plazas a reservar:</label>
                <input
                  id="numeroPlazas"
                  type="number"
                  min="1"
                  max={calcularPlazasLibres(eventoSeleccionado)}
                  value={numeroPlazasReserva}
                  onChange={(e) => setNumeroPlazasReserva(parseInt(e.target.value))}
                  className="form-input"
                  disabled={reservando}
                />
                <small className="helper-text">
                  Máximo {calcularPlazasLibres(eventoSeleccionado)} plazas disponibles
                </small>
              </div>
            </div>
            
            <div className="modal-footer">
              <button 
                className="btn btn-secondary"
                onClick={cerrarModalReserva}
                disabled={reservando}
              >
                Cancelar
              </button>
              <button 
                className="btn btn-success"
                onClick={realizarReserva}
                disabled={reservando || numeroPlazasReserva < 1 || numeroPlazasReserva > calcularPlazasLibres(eventoSeleccionado)}
              >
                {reservando ? 'Reservando...' : `Confirmar Reserva (${numeroPlazasReserva} plaza${numeroPlazasReserva !== 1 ? 's' : ''})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExplorarEventos;