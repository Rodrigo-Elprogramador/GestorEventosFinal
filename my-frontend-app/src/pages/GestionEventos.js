// Importaciones necesarias para el componente
import React, { useState, useEffect, useContext, useCallback } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import '../css/GestionEventos.css';

const GestionEventos = () => {
  // Extraer datos del contexto de autenticación
  const { token, isAuthenticated, isAdmin } = useContext(AuthContext);
  
  // Hook para navegación programática
  const navigate = useNavigate();
  
  // Estados del componente para UI y datos
  const [mostrarFormulario, setMostrarFormulario] = useState(false);   // Control de visibilidad del modal
  const [eventos, setEventos] = useState([]);                         // Lista de todos los eventos
  const [espaciosFisicos, setEspaciosFisicos] = useState([]);         // Lista de espacios físicos activos
  const [loading, setLoading] = useState(true);                       // Estado de carga inicial
  
  // Estado para los datos del formulario de creación de eventos
  const [formData, setFormData] = useState({
    nombre: '',                 // Nombre del evento
    descripcion: '',           // Descripción del evento
    organizador: '',           // Nombre del organizador
    numeroPlazas: '',          // Número de plazas disponibles
    categoria: 'ACADEMICOS',   // Categoría por defecto
    fechaInicio: '',           // Fecha y hora de inicio
    fechaFin: '',             // Fecha y hora de finalización
    physicalSpaceId: ''        // ID del espacio físico seleccionado
  });

  // Función memoizada para cargar eventos desde la API
  const cargarEventos = useCallback(async () => {
    // Verificar que existe token antes de hacer petición
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    
    try {
      // Realizar petición GET para obtener todos los eventos
      const response = await fetch('http://localhost:3000/api/events', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Procesar respuesta exitosa
        const data = await response.json();
        setEventos(data);
      } else {
        // Manejar errores de autenticación específicamente
        if (response.status === 401 || response.status === 403) {
          alert('Error de autenticación. Por favor, inicia sesión nuevamente.');
        } else {
          alert(`Error al cargar eventos: ${response.status}`);
        }
        setEventos([]);
      }
    } catch (error) {
      // Manejar errores de red
      console.error('Error de red:', error);
      alert('Error de conexión al servidor');
      setEventos([]);
    } finally {
      // Finalizar estado de carga independientemente del resultado
      setLoading(false);
    }
  }, [token]);

  // Función memoizada para cargar espacios físicos activos
  const cargarEspaciosFisicos = useCallback(async () => {
    console.log('Iniciando carga de espacios físicos...');
    console.log('Token disponible:', !!token);
    
    try {
      // Petición específica para espacios activos únicamente
      const response = await fetch('http://localhost:3000/api/physical-spaces/active', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (response.ok) {
        const data = await response.json();
        console.log('Espacios físicos recibidos:', data);
        console.log('Cantidad de espacios:', data.length);
        setEspaciosFisicos(data);
      } else {
        // Log detallado de errores para debugging
        console.error('Error en la respuesta:', response.status, response.statusText);
        try {
          const errorData = await response.json();
          console.error('Error data:', errorData);
        } catch (e) {
          console.error('No se pudo leer el error');
        }
      }
    } catch (error) {
      console.error('Error de red al cargar espacios físicos:', error);
    }
  }, [token]);

  // Efecto para cargar datos iniciales cuando cambie el token
  useEffect(() => {
    if (token) {
      // Cargar ambos conjuntos de datos si hay token
      cargarEventos();
      cargarEspaciosFisicos();
    } else {
      setLoading(false);
    }
  }, [token, cargarEventos, cargarEspaciosFisicos]);

  // Renderizado condicional para usuarios no autenticados
  if (!isAuthenticated) {
    return (
      <div className="unauthorized-message">
        <h2>Acceso no autorizado</h2>
        <p>Debes iniciar sesión para acceder a esta página.</p>
      </div>
    );
  }

  // Renderizado condicional para usuarios no administradores
  if (!isAdmin) {
    return (
      <div className="unauthorized-message">
        <h2>Acceso restringido</h2>
        <p>Solo los administradores pueden acceder a esta página.</p>
      </div>
    );
  }

  // Función para manejar cambios en los inputs del formulario
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    // Actualizar solo el campo específico manteniendo el resto del estado
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Función para formatear fechas para mostrar en las tablas
  const formatDateForDisplay = (dateTimeString) => {
    if (!dateTimeString) return '';
    const date = new Date(dateTimeString);
    // Formato español para fechas y horas
    return date.toLocaleString('es-ES');
  };

  // Función para obtener la capacidad del espacio físico seleccionado en el formulario
  const getCapacidadEspacioSeleccionado = () => {
    if (!formData.physicalSpaceId) return null;
    const espacio = espaciosFisicos.find(e => e.id === parseInt(formData.physicalSpaceId));
    return espacio ? espacio.capacidad : null;
  };

  // Función para verificar si un evento puede ser cancelado
  const puedeSerCancelado = (evento) => {
    const fechaInicio = new Date(evento.fechaInicio);
    const fechaActual = new Date();
    // Solo eventos futuros y no cancelados pueden ser cancelados
    return fechaInicio > fechaActual && !evento.cancelado;
  };

  // Función de validación completa del formulario antes de envío
  const validarFormulario = () => {
    const errors = [];

    // Validaciones de fechas
    if (formData.fechaInicio && formData.fechaFin) {
      const fechaInicio = new Date(formData.fechaInicio);
      const fechaFin = new Date(formData.fechaFin);
      const fechaActual = new Date();
      
      // Verificar que fecha fin sea posterior a fecha inicio
      if (fechaFin <= fechaInicio) {
        errors.push('La fecha de fin debe ser posterior a la fecha de inicio');
      }

      // Verificar que fecha inicio sea futura
      if (fechaInicio <= fechaActual) {
        errors.push('La fecha de inicio debe ser posterior a la fecha actual');
      }
    }

    // Validación de capacidad del espacio físico
    if (formData.physicalSpaceId && formData.numeroPlazas) {
      const espacioSeleccionado = espaciosFisicos.find(espacio => 
        espacio.id === parseInt(formData.physicalSpaceId)
      );
      
      // Verificar que número de plazas no supere capacidad del espacio
      if (espacioSeleccionado && parseInt(formData.numeroPlazas) > espacioSeleccionado.capacidad) {
        errors.push(`El número de plazas (${formData.numeroPlazas}) no puede superar la capacidad del espacio seleccionado "${espacioSeleccionado.nombre}" (${espacioSeleccionado.capacidad})`);
      }
    }

    return errors;
  };

  // Función asíncrona para manejar envío del formulario de creación
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Verificar token antes de proceder
    if (!token) {
      alert('Error: No hay token de autenticación');
      return;
    }

    // Ejecutar validaciones antes de enviar
    const errores = validarFormulario();
    if (errores.length > 0) {
      alert('Errores de validación:\n' + errores.join('\n'));
      return;
    }
    
    try {
      // Realizar petición POST para crear nuevo evento
      const response = await fetch('http://localhost:3000/api/events', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nombre: formData.nombre,
          descripcion: formData.descripcion,
          organizador: formData.organizador,
          numeroPlazas: parseInt(formData.numeroPlazas),  // Convertir a número
          categoria: formData.categoria,
          fechaInicio: formData.fechaInicio,
          fechaFin: formData.fechaFin,
          physicalSpaceId: parseInt(formData.physicalSpaceId)  // Convertir a número
        }),
      });

      if (response.ok) {
        // Éxito: cerrar modal y recargar datos
        alert('Evento creado exitosamente!');
        cerrarFormulario();
        cargarEventos();
      } else {
        // Manejar errores específicos del backend
        const errorData = await response.json().catch(() => ({ message: 'Error desconocido' }));
        
        if (response.status === 400) {
          // Mensajes específicos para diferentes tipos de errores de validación
          if (errorData.message.includes('capacidad')) {
            alert('Error: El número de plazas supera la capacidad del espacio físico seleccionado.');
          } else if (errorData.message.includes('conflicto') || errorData.message.includes('horario') || errorData.message.includes('coincide')) {
            alert('Error: Ya existe otro evento activo en el mismo espacio físico durante esas fechas y horas.');
          } else if (errorData.message.includes('activo')) {
            alert('Error: El espacio físico seleccionado no está activo.');
          } else {
            alert(`Error de validación: ${errorData.message}`);
          }
        } else {
          alert(`Error: ${errorData.message || 'Error desconocido'}`);
        }
      }
    } catch (error) {
      console.error('Error al guardar evento:', error);
      alert('Error al guardar el evento');
    }
  };

  // Función para cancelar un evento existente
  const cancelarEvento = async (id, nombre, fechaInicio) => {
    const fechaInicioEvento = new Date(fechaInicio);
    const fechaActual = new Date();

    // Verificar que el evento no haya comenzado
    if (fechaInicioEvento <= fechaActual) {
      alert('No se puede cancelar un evento que ya ha comenzado o ha pasado.');
      return;
    }

    // Confirmación con advertencia sobre las reservas
    if (!window.confirm(
      `¿Estás seguro de que quieres cancelar el evento "${nombre}"?\n\n` +
      `ADVERTENCIA: Esta acción cancelará todas las reservas hechas por los clientes y no se puede deshacer.`
    )) {
      return;
    }

    try {
      // Realizar petición PATCH para cancelar el evento
      const response = await fetch(`http://localhost:3000/api/events/${id}/cancel`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        alert('Evento cancelado exitosamente. Todas las reservas han sido anuladas.');
        cargarEventos();  // Recargar lista para reflejar cambios
      } else {
        const errorData = await response.json().catch(() => ({ message: 'Error desconocido' }));
        alert(`Error al cancelar evento: ${errorData.message}`);
      }
    } catch (error) {
      console.error('Error al cancelar evento:', error);
      alert('Error al cancelar el evento');
    }
  };

  // Función para abrir formulario de nuevo evento con datos limpios
  const abrirFormularioNuevo = () => {
    setFormData({
      nombre: '',
      descripcion: '',
      organizador: '',
      numeroPlazas: '',
      categoria: 'ACADEMICOS',
      fechaInicio: '',
      fechaFin: '',
      physicalSpaceId: ''
    });
    setMostrarFormulario(true);
  };

  // Función para cerrar formulario y limpiar datos
  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    setFormData({
      nombre: '',
      descripcion: '',
      organizador: '',
      numeroPlazas: '',
      categoria: 'ACADEMICOS',
      fechaInicio: '',
      fechaFin: '',
      physicalSpaceId: ''
    });
  };

  // Función para filtrar y obtener solo eventos activos
  const getEventosActivos = () => {
    const fechaActual = new Date();
    return eventos.filter(evento => {
      const fechaFin = new Date(evento.fechaFin);
      // Eventos que no están cancelados y no han terminado
      return !evento.cancelado && fechaFin > fechaActual;
    });
  };

  // Función para filtrar y obtener eventos terminados o cancelados
  const getEventosTerminados = () => {
    const fechaActual = new Date();
    return eventos.filter(evento => {
      const fechaFin = new Date(evento.fechaFin);
      // Eventos cancelados o que ya finalizaron
      return evento.cancelado || fechaFin <= fechaActual;
    });
  };

  return (
    <div className="gestion-eventos">
      <div className="header-section">
        <div className="header-left">
          <button 
            onClick={() => navigate('/homeadmin')}
            className="back-button"
            title="Volver a Home Admin"
          >
            ← Volver
          </button>
          <h1 className="page-title">Gestión de Eventos</h1>
        </div>
        
        <button 
          onClick={abrirFormularioNuevo}
          className="new-button"
        >
          Nuevo Evento
        </button>
      </div>

      <div className="table-section">
        {loading ? (
          <div className="loading-message">
            Cargando eventos...
          </div>
        ) : (
          <>
            {/* Tabla de Eventos Activos */}
            <div className="table-container">
              <h2 className="table-section-title">
                Eventos Activos ({getEventosActivos().length})
              </h2>
              <table className="events-table">
                <thead className="table-header">
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Organizador</th>
                    <th>Categoría</th>
                    <th>Plazas</th>
                    <th>Fecha Inicio</th>
                    <th>Fecha Fin</th>
                    <th>Espacio</th>
                    <th className="actions-column">Acciones</th>
                  </tr>
                </thead>
                <tbody className="table-body">
                  {getEventosActivos().map(evento => (
                    <tr key={evento.id}>
                      <td>{evento.id}</td>
                      <td>{evento.nombre}</td>
                      <td>{evento.organizador}</td>
                      <td>{evento.categoria}</td>
                      <td>{evento.numeroPlazas}</td>
                      <td>{formatDateForDisplay(evento.fechaInicio)}</td>
                      <td>{formatDateForDisplay(evento.fechaFin)}</td>
                      <td>
                        {evento.PhysicalSpace ? `${evento.PhysicalSpace.nombre} (Cap: ${evento.PhysicalSpace.capacidad})` : 'N/A'}
                      </td>
                      <td className="actions-cell">
                        <div className="actions-buttons">
                          {puedeSerCancelado(evento) && (
                            <button
                              onClick={() => cancelarEvento(evento.id, evento.nombre, evento.fechaInicio)}
                              className="cancel-button"
                              title="Cancelar evento"
                            >
                              🚫 Cancelar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {getEventosActivos().length === 0 && (
                <div className="no-data-message">
                  No hay eventos activos
                </div>
              )}
            </div>

            {/* Tabla de Eventos Terminados */}
            <div className="table-container">
              <h2 className="table-section-title">
                Eventos Terminados ({getEventosTerminados().length})
              </h2>
              <table className="events-table">
                <thead className="table-header">
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Organizador</th>
                    <th>Categoría</th>
                    <th>Plazas</th>
                    <th>Fecha Inicio</th>
                    <th>Fecha Fin</th>
                    <th>Espacio</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody className="table-body">
                  {getEventosTerminados().map(evento => (
                    <tr key={evento.id} className="terminated-event-row">
                      <td>{evento.id}</td>
                      <td>{evento.nombre}</td>
                      <td>{evento.organizador}</td>
                      <td>{evento.categoria}</td>
                      <td>{evento.numeroPlazas}</td>
                      <td>{formatDateForDisplay(evento.fechaInicio)}</td>
                      <td>{formatDateForDisplay(evento.fechaFin)}</td>
                      <td>
                        {evento.PhysicalSpace ? `${evento.PhysicalSpace.nombre} (Cap: ${evento.PhysicalSpace.capacidad})` : 'N/A'}
                      </td>
                      <td>
                        <span className={`status-badge ${evento.cancelado ? 'status-cancelled' : 'status-finished'}`}>
                          {evento.cancelado ? 'CANCELADO' : 'TERMINADO'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {getEventosTerminados().length === 0 && (
                <div className="no-data-message">
                  No hay eventos terminados
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Modal del formulario permanece igual */}
      {mostrarFormulario && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Nuevo Evento</h2>
              <button onClick={cerrarFormulario} className="close-button">
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="form-container">
              <div className="form-group">
                <label className="form-label">Nombre *</label>
                <input 
                  type="text" 
                  name="nombre"
                  value={formData.nombre}
                  onChange={handleInputChange}
                  placeholder="Nombre del evento"
                  required
                  className="form-input"
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Descripción</label>
                <textarea 
                  name="descripcion"
                  value={formData.descripcion}
                  onChange={handleInputChange}
                  placeholder="Descripción del evento"
                  rows="3"
                  className="form-textarea"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Organizador *</label>
                <input 
                  type="text" 
                  name="organizador"
                  value={formData.organizador}
                  onChange={handleInputChange}
                  placeholder="Nombre del organizador"
                  required
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Espacio Físico * (Solo espacios activos)</label>
                <select 
                  name="physicalSpaceId"
                  value={formData.physicalSpaceId}
                  onChange={handleInputChange}
                  required
                  className="form-select"
                >
                  <option value="">Seleccionar espacio físico activo</option>
                  {espaciosFisicos.map(espacio => (
                    <option key={espacio.id} value={espacio.id}>
                      {espacio.nombre} - Capacidad: {espacio.capacidad} - {espacio.direccion}
                    </option>
                  ))}
                </select>
                <small className="debug-info">
                  {espaciosFisicos.length} espacios activos disponibles
                </small>
                {espaciosFisicos.length === 0 && (
                  <small className="warning-message">
                    ⚠️ No hay espacios físicos activos disponibles. Verifica que existan espacios con estado ACTIVO.
                  </small>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">
                  Número de Plazas *
                  {getCapacidadEspacioSeleccionado() && (
                    <span className="capacity-info">
                      {' '}(Capacidad máxima del espacio: {getCapacidadEspacioSeleccionado()})
                    </span>
                  )}
                </label>
                <input 
                  type="number" 
                  name="numeroPlazas"
                  value={formData.numeroPlazas}
                  onChange={handleInputChange}
                  placeholder="Número de plazas disponibles"
                  required
                  min="1"
                  max={getCapacidadEspacioSeleccionado() || undefined}
                  className={`form-input ${
                    formData.numeroPlazas && getCapacidadEspacioSeleccionado() && 
                    parseInt(formData.numeroPlazas) > getCapacidadEspacioSeleccionado() 
                    ? 'error' : ''
                  }`}
                />
                {formData.numeroPlazas && getCapacidadEspacioSeleccionado() && 
                 parseInt(formData.numeroPlazas) > getCapacidadEspacioSeleccionado() && (
                  <small className="capacity-warning">
                    ⚠️ El número de plazas supera la capacidad del espacio seleccionado
                  </small>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Categoría *</label>
                <select 
                  name="categoria"
                  value={formData.categoria}
                  onChange={handleInputChange}
                  required
                  className="form-select"
                >
                  <option value="ACADEMICOS">Académicos</option>
                  <option value="CULTURALES">Culturales</option>
                  <option value="ENTRETENIMIENTO">Entretenimiento</option>
                  <option value="DEPORTES">Deportes</option>
                  <option value="OTROS">Otros</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Fecha y Hora de Inicio *</label>
                <input 
                  type="datetime-local" 
                  name="fechaInicio"
                  value={formData.fechaInicio}
                  onChange={handleInputChange}
                  required
                  min={new Date().toISOString().slice(0, 16)}
                  className="form-input"
                />
                <small className="debug-info">
                  La fecha debe ser posterior a la fecha actual
                </small>
              </div>

              <div className="form-group">
                <label className="form-label">Fecha y Hora de Fin *</label>
                <input 
                  type="datetime-local" 
                  name="fechaFin"
                  value={formData.fechaFin}
                  onChange={handleInputChange}
                  required
                  min={formData.fechaInicio || undefined}
                  className="form-input"
                />
                <small className="debug-info">
                  La fecha de fin debe ser posterior a la fecha de inicio
                </small>
              </div>

              <div className="form-buttons">
                <button type="button" onClick={cerrarFormulario} className="cancel-button">
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="submit-button create"
                >
                  Crear Evento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionEventos;