// Importaciones necesarias para el componente
import React, { useState, useEffect, useContext, useCallback } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import '../css/GestionEspacios.css';

const GestionEspacios = () => {
  // Extraer datos del contexto de autenticación
  const { token, isAuthenticated, isAdmin } = useContext(AuthContext);
  
  // Hook para navegación programática
  const navigate = useNavigate();
  
  // Estados del componente
  const [mostrarFormulario, setMostrarFormulario] = useState(false);  // Controla visibilidad del modal
  const [espacios, setEspacios] = useState([]);                       // Lista de espacios físicos
  const [loading, setLoading] = useState(true);                       // Estado de carga inicial
  
  // Estado para los datos del formulario de creación
  const [formData, setFormData] = useState({
    nombre: '',           // Nombre del espacio
    propietario: '',      // Propietario del espacio
    capacidad: '',        // Capacidad máxima de personas
    direccion: '',        // Dirección física del espacio
    descripcion: '',      // Descripción opcional
    estado: 'ACTIVO'      // Estado por defecto
  });

  // Función memoizada para cargar espacios desde la API
  const cargarEspacios = useCallback(async () => {
    // Verificar que existe token antes de hacer la petición
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    
    try {
      // Realizar petición GET para obtener espacios físicos
      const response = await fetch('http://localhost:3000/api/physical-spaces', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Procesar respuesta exitosa
        const data = await response.json();
        setEspacios(data);
      } else {
        // Manejar errores específicos de autenticación
        if (response.status === 401 || response.status === 403) {
          alert('Error de autenticación. Por favor, inicia sesión nuevamente.');
        } else {
          alert(`Error al cargar espacios: ${response.status}`);
        }
        setEspacios([]);
      }
    } catch (error) {
      // Manejar errores de red
      console.error('Error de red:', error);
      alert('Error de conexión al servidor');
      setEspacios([]);
    } finally {
      // Finalizar estado de carga independientemente del resultado
      setLoading(false);
    }
  }, [token]);

  // Efecto para cargar espacios cuando cambie el token
  useEffect(() => {
    if (token) {
      cargarEspacios();
    } else {
      setLoading(false);
    }
  }, [token, cargarEspacios]);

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

  // Función asíncrona para enviar el formulario de creación
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Verificar token antes de enviar
    if (!token) {
      alert('Error: No hay token de autenticación');
      return;
    }
    
    try {
      // Realizar petición POST para crear nuevo espacio
      const response = await fetch('http://localhost:3000/api/physical-spaces', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          capacidad: parseInt(formData.capacidad)  // Convertir capacidad a número
        }),
      });

      if (response.ok) {
        // Éxito: notificar, cerrar formulario y recargar datos
        alert('Espacio físico creado exitosamente!');
        cerrarFormulario();
        cargarEspacios();
      } else {
        // Error: extraer mensaje de error y mostrarlo
        const errorData = await response.json().catch(() => ({ message: 'Error desconocido' }));
        alert(`Error: ${errorData.message}`);
      }
    } catch (error) {
      // Manejar errores de red
      console.error('Error al crear espacio:', error);
      alert('Error al crear el espacio físico');
    }
  };

  // Función para cerrar temporalmente un espacio (cambiar estado a CERRADO)
  const cerrarEspacioTemporal = async (id, nombre) => {
    // Confirmación del usuario con información adicional
    if (!window.confirm(
      `¿Estás seguro de que quieres cerrar temporalmente el espacio "${nombre}"?\n\n` +
      `Solo se puede cerrar si no tiene eventos activos.`
    )) {
      return;
    }

    try {
      // Petición PATCH para cerrar el espacio
      const response = await fetch(`http://localhost:3000/api/physical-spaces/${id}/close`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Éxito: notificar y recargar datos
        alert('Espacio físico cerrado temporalmente exitosamente!');
        cargarEspacios();
      } else {
        // Manejar errores específicos del cierre
        const errorData = await response.json().catch(() => ({ message: 'Error desconocido' }));
        if (response.status === 400 && errorData.message.includes('eventos activos')) {
          alert('No se puede cerrar el espacio porque tiene eventos activos programados.');
        } else {
          alert(`Error al cerrar espacio: ${errorData.message}`);
        }
      }
    } catch (error) {
      console.error('Error al cerrar espacio:', error);
      alert('Error al cerrar el espacio físico');
    }
  };

  // Función para reactivar un espacio cerrado (cambiar estado a ACTIVO)
  const reactivarEspacio = async (id, nombre) => {
    // Confirmación del usuario
    if (!window.confirm(`¿Estás seguro de que quieres reactivar el espacio "${nombre}"?`)) {
      return;
    }

    try {
      // Usar endpoint de actualización existente para cambiar estado
      const response = await fetch(`http://localhost:3000/api/physical-spaces/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          estado: 'ACTIVO'  // Solo actualizar el estado
        }),
      });

      if (response.ok) {
        alert('Espacio físico reactivado exitosamente!');
        cargarEspacios();
      } else {
        const errorData = await response.json().catch(() => ({ message: 'Error desconocido' }));
        console.error('Error al reactivar:', response.status, errorData);
        alert(`Error al reactivar espacio: ${errorData.message}`);
      }
    } catch (error) {
      console.error('Error al reactivar espacio:', error);
      alert('Error al conectar con el servidor para reactivar el espacio');
    }
  };

  // Función para abrir el formulario de nuevo espacio
  const abrirFormularioNuevo = () => {
    // Resetear datos del formulario a valores por defecto
    setFormData({
      nombre: '',
      propietario: '',
      capacidad: '',
      direccion: '',
      descripcion: '',
      estado: 'ACTIVO'
    });
    setMostrarFormulario(true);
  };

  // Función para eliminar permanentemente un espacio
  const eliminarEspacio = async (id, nombre) => {
    // Confirmación con advertencia de eliminación permanente
    if (!window.confirm(`¿Estás seguro de que quieres eliminar permanentemente el espacio "${nombre}"?`)) {
      return;
    }

    try {
      // Petición DELETE para eliminar el espacio
      const response = await fetch(`http://localhost:3000/api/physical-spaces/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        alert('Espacio físico eliminado exitosamente!');
        cargarEspacios();
      } else {
        // Manejar restricciones de eliminación (espacios con eventos)
        const errorData = await response.json().catch(() => ({ message: 'Error desconocido' }));
        if (response.status === 400 && errorData.message.includes('eventos')) {
          alert('No se puede eliminar el espacio porque tiene eventos asociados.');
        } else {
          alert(`Error al eliminar: ${errorData.message}`);
        }
      }
    } catch (error) {
      console.error('Error al eliminar espacio:', error);
      alert('Error al eliminar el espacio físico');
    }
  };

  // Función para cerrar el formulario modal y resetear datos
  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    // Limpiar todos los campos del formulario
    setFormData({
      nombre: '',
      propietario: '',
      capacidad: '',
      direccion: '',
      descripcion: '',
      estado: 'ACTIVO'
    });
  };

  return (
    <div className="gestion-espacios">
      <div className="header-section">
        <div className="header-left">
          <button 
            onClick={() => navigate('/homeadmin')}
            className="back-button"
            title="Volver a Home Admin"
          >
            ← Volver
          </button>
          <h1 className="page-title">Gestión de Espacios Físicos</h1>
        </div>
        
        <button 
          onClick={abrirFormularioNuevo}
          className="new-button"
        >
          Nuevo Espacio
        </button>
      </div>

      <div className="table-section">
        {loading ? (
          <div className="loading-message">
            Cargando espacios...
          </div>
        ) : (
          <>
            <table className="spaces-table">
              <thead className="table-header">
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Propietario</th>
                  <th>Capacidad</th>
                  <th>Dirección</th>
                  <th>Estado</th>
                  <th className="actions-column">Acciones</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {espacios.map(espacio => (
                  <tr key={espacio.id}>
                    <td>{espacio.id}</td>
                    <td>{espacio.nombre}</td>
                    <td>{espacio.propietario}</td>
                    <td>{espacio.capacidad}</td>
                    <td>{espacio.direccion}</td>
                    <td>
                      <span className={`status-badge ${espacio.estado === 'ACTIVO' ? 'status-active' : 'status-inactive'}`}>
                        {espacio.estado}
                      </span>
                    </td>
                    <td className="actions-cell">
                      <div className="actions-buttons" > 
                        {espacio.estado === 'ACTIVO' ? (
                          <button
                            onClick={() => cerrarEspacioTemporal(espacio.id, espacio.nombre)}
                            className="cerrar-button"
                            title="Cerrar temporalmente (solo si no tiene eventos activos)"
                          >
                             🔒 Cerrar
                          </button>
                        ) : (
                          <button
                            onClick={() => reactivarEspacio(espacio.id, espacio.nombre)}
                            className="activate-button"
                            title="Reactivar espacio"
                          >
                            ✅ Activar
                          </button>
                        )}
                        
                        <button
                          onClick={() => eliminarEspacio(espacio.id, espacio.nombre)}
                          className="delete-button"
                          title="Eliminar espacio permanentemente"
                        >
                          🗑️ Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {espacios.length === 0 && (
              <div className="no-data-message">
                No hay espacios físicos registrados
              </div>
            )}
          </>
        )}
      </div>

      {mostrarFormulario && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Nuevo Espacio Físico</h2>
              <button onClick={cerrarFormulario} className="modal-close-button">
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
                  placeholder="Nombre del espacio"
                  required
                  className="form-input"
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Propietario *</label>
                <input 
                  type="text" 
                  name="propietario"
                  value={formData.propietario}
                  onChange={handleInputChange}
                  placeholder="Propietario del espacio"
                  required
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Capacidad *</label>
                <input 
                  type="number" 
                  name="capacidad"
                  value={formData.capacidad}
                  onChange={handleInputChange}
                  placeholder="Número de personas"
                  required
                  min="1"
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Dirección *</label>
                <input 
                  type="text" 
                  name="direccion"
                  value={formData.direccion}
                  onChange={handleInputChange}
                  placeholder="Dirección del espacio"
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
                  placeholder="Descripción del espacio (opcional)"
                  rows="3"
                  className="form-textarea"
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Estado</label>
                <select 
                  name="estado"
                  value={formData.estado}
                  onChange={handleInputChange}
                  className="form-select"
                >
                  <option value="ACTIVO">Activo</option>
                  <option value="CERRADO">Cerrado</option>
                </select>
              </div>

              <div className="form-buttons">
                <button type="button" onClick={cerrarFormulario} className="cancel-button">
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="submit-button create"
                >
                  Crear Espacio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionEspacios;