// Importación de modelos y operadores necesarios
const PhysicalSpace = require('../models/PhysicalSpace'); // Modelo para espacios físicos
const Event = require('../models/Event'); // Modelo para eventos (para verificar relaciones)
const { Op } = require('sequelize'); // Operadores de consulta de Sequelize

const physicalSpaceController = {
  // Crear un nuevo espacio físico
  createPhysicalSpace: async (req, res) => {
    try {
      // Extraer datos del cuerpo de la petición
      const { nombre, propietario, capacidad, direccion, descripcion, estado } = req.body;

      // Validación de campos obligatorios
      if (!nombre || !propietario || !capacidad || !direccion) {
        return res.status(400).json({ message: 'Nombre, propietario, capacidad y dirección son requeridos' });
      }

      // Crear nuevo espacio físico en la base de datos
      const physicalSpace = await PhysicalSpace.create({
        nombre,
        propietario,
        capacidad,
        direccion,
        descripcion,
        estado: estado || 'ACTIVO' // Estado por defecto es ACTIVO si no se especifica
      });

      // Respuesta exitosa con el espacio creado
      res.status(201).json({
        message: 'Espacio físico creado exitosamente',
        physicalSpace
      });
    } catch (error) {
      // Manejo de errores del servidor o de base de datos
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Obtener todos los espacios físicos registrados
  getAllPhysicalSpaces: async (req, res) => {
    try {
      // Consultar todos los espacios físicos sin filtros
      const physicalSpaces = await PhysicalSpace.findAll();
      res.json(physicalSpaces);
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Obtener un espacio físico específico por su ID
  getPhysicalSpaceById: async (req, res) => {
    try {
      const { id } = req.params; // Extraer ID de los parámetros de la URL
      const physicalSpace = await PhysicalSpace.findByPk(id); // Buscar por clave primaria

      // Verificar si el espacio existe
      if (!physicalSpace) {
        return res.status(404).json({ message: 'Espacio físico no encontrado' });
      }

      res.json(physicalSpace);
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Actualizar información de un espacio físico existente
  updatePhysicalSpace: async (req, res) => {
    try {
      const { id } = req.params;
      const { nombre, propietario, capacidad, direccion, descripcion, estado } = req.body;

      // Buscar el espacio a actualizar
      const physicalSpace = await PhysicalSpace.findByPk(id);
      if (!physicalSpace) {
        return res.status(404).json({ message: 'Espacio físico no encontrado' });
      }

      // Actualizar campos manteniendo valores existentes si no se proporcionan nuevos
      await physicalSpace.update({
        nombre: nombre || physicalSpace.nombre,
        propietario: propietario || physicalSpace.propietario,
        capacidad: capacidad || physicalSpace.capacidad,
        direccion: direccion || physicalSpace.direccion,
        descripcion: descripcion || physicalSpace.descripcion,
        estado: estado || physicalSpace.estado
      });

      res.json({
        message: 'Espacio físico actualizado exitosamente',
        physicalSpace
      });
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Eliminar permanentemente un espacio físico de la base de datos
  deletePhysicalSpace: async (req, res) => {
    try {
      const { id } = req.params;
      const physicalSpace = await PhysicalSpace.findByPk(id);

      // Verificar que el espacio existe antes de eliminarlo
      if (!physicalSpace) {
        return res.status(404).json({ message: 'Espacio físico no encontrado' });
      }

      // Eliminar físicamente el registro de la base de datos
      await physicalSpace.destroy();
      res.json({ message: 'Espacio físico eliminado exitosamente' });
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Obtener solo espacios físicos que están activos
  getActivePhysicalSpaces: async (req, res) => {
    try {
      // Filtrar espacios por estado ACTIVO
      const physicalSpaces = await PhysicalSpace.findAll({
        where: { estado: 'ACTIVO' }
      });
      res.json(physicalSpaces);
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Cerrar temporalmente un espacio físico (solo si no tiene eventos activos)
  closePhysicalSpace: async (req, res) => {
    try {
      const { id } = req.params;
      const physicalSpace = await PhysicalSpace.findByPk(id);

      // Verificar que el espacio físico existe
      if (!physicalSpace) {
        return res.status(404).json({ message: 'Espacio físico no encontrado' });
      }

      // Verificar que no tiene eventos activos (no cancelados y con fecha futura)
      const now = new Date(); // Fecha y hora actual
      const activeEvents = await Event.findAll({
        where: {
          physicalSpaceId: id, // Eventos en este espacio específico
          cancelado: false,    // Solo eventos no cancelados
          fechaFin: { [Op.gt]: now } // Solo eventos que aún no han terminado
        }
      });

      // Si hay eventos activos, no permitir el cierre del espacio
      if (activeEvents.length > 0) {
        return res.status(400).json({ 
          message: 'No se puede cerrar el espacio físico porque tiene eventos activos programados',
          activeEvents: activeEvents.map(e => ({
            id: e.id,
            nombre: e.nombre,
            fechaInicio: e.fechaInicio,
            fechaFin: e.fechaFin
          }))
        });
      }

      // Actualizar el estado del espacio a CERRADO
      await physicalSpace.update({ estado: 'CERRADO' });

      res.json({
        message: 'Espacio físico cerrado temporalmente',
        physicalSpace
      });
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  }
};

// Exportar el controlador para uso en las rutas
module.exports = physicalSpaceController;