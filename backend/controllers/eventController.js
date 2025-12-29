// Importación de modelos y operadores de Sequelize
const Event = require('../models/Event');
const PhysicalSpace = require('../models/PhysicalSpace');
const Reservation = require('../models/Reservation'); // Modelo para manejar reservas
const { Op } = require('sequelize'); // Operadores de consulta de Sequelize

const eventController = {
  // Crear evento
  createEvent: async (req, res) => {
    try {
      // Desestructuración de los datos del cuerpo de la petición
      const { nombre, descripcion, organizador, numeroPlazas, categoria, fechaInicio, fechaFin, physicalSpaceId } = req.body;

      // Validación de campos obligatorios
      if (!nombre || !organizador || !numeroPlazas || !categoria || !fechaInicio || !fechaFin || !physicalSpaceId) {
        return res.status(400).json({ message: 'Todos los campos obligatorios deben ser completados' });
      }

      // Verificar que el espacio físico existe y está activo
      const physicalSpace = await PhysicalSpace.findByPk(physicalSpaceId);
      if (!physicalSpace) {
        return res.status(404).json({ message: 'Espacio físico no encontrado' });
      }

      if (physicalSpace.estado !== 'ACTIVO') {
        return res.status(400).json({ message: 'El espacio físico debe estar activo para crear eventos' });
      }

      // Verificar que las plazas no excedan la capacidad del espacio
      if (numeroPlazas > physicalSpace.capacidad) {
        return res.status(400).json({ message: 'El número de plazas no puede exceder la capacidad del espacio físico' });
      }

      // Verificar conflictos de horario con otros eventos no cancelados en el mismo espacio
      const conflictingEvents = await Event.findAll({
        where: {
          physicalSpaceId,
          cancelado: false,
          [Op.or]: [
            // Caso 1: El nuevo evento comienza durante otro evento existente
            {
              fechaInicio: { [Op.lte]: fechaInicio },
              fechaFin: { [Op.gt]: fechaInicio }
            },
            // Caso 2: El nuevo evento termina durante otro evento existente
            {
              fechaInicio: { [Op.lt]: fechaFin },
              fechaFin: { [Op.gte]: fechaFin }
            },
            // Caso 3: El nuevo evento engloba completamente a otro evento
            {
              fechaInicio: { [Op.gte]: fechaInicio },
              fechaFin: { [Op.lte]: fechaFin }
            }
          ]
        }
      });

      // Si hay conflictos, devolver error con información de los eventos conflictivos
      if (conflictingEvents.length > 0) {
        return res.status(400).json({ 
          message: 'Ya existe un evento programado en ese espacio físico durante el horario seleccionado',
          conflictingEvents: conflictingEvents.map(e => ({
            id: e.id,
            nombre: e.nombre,
            fechaInicio: e.fechaInicio,
            fechaFin: e.fechaFin
          }))
        });
      }

      // Crear el nuevo evento en la base de datos
      const event = await Event.create({
        nombre,
        descripcion,
        organizador,
        numeroPlazas,
        categoria,
        fechaInicio,
        fechaFin,
        physicalSpaceId
      });

      // Obtener el evento creado con información del espacio físico incluida
      const eventWithSpace = await Event.findByPk(event.id, {
        include: PhysicalSpace
      });

      res.status(201).json({
        message: 'Evento creado exitosamente',
        event: eventWithSpace
      });
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Obtener todos los eventos con espacios físicos y reservas
  getAllEvents: async (req, res) => {
    try {
      const events = await Event.findAll({
        include: [
          {
            model: PhysicalSpace // Incluir información del espacio físico
          },
          {
            model: Reservation,
            required: false, // LEFT JOIN para incluir eventos sin reservas
            attributes: ['id', 'numeroPlazas', 'cancelada', 'userId', 'fechaReserva']
          }
        ]
      });
      res.json(events);
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Obtener evento por ID específico
  getEventById: async (req, res) => {
    try {
      const { id } = req.params;
      const event = await Event.findByPk(id, {
        include: PhysicalSpace // Incluir datos del espacio físico
      });

      if (!event) {
        return res.status(404).json({ message: 'Evento no encontrado' });
      }

      res.json(event);
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Actualizar evento existente
  updateEvent: async (req, res) => {
    try {
      const { id } = req.params;
      const { nombre, descripcion, organizador, numeroPlazas, categoria, fechaInicio, fechaFin, physicalSpaceId } = req.body;

      // Buscar el evento a actualizar
      const event = await Event.findByPk(id);
      if (!event) {
        return res.status(404).json({ message: 'Evento no encontrado' });
      }

      // Determinar el espacio físico objetivo (nuevo o actual)
      const targetPhysicalSpaceId = physicalSpaceId || event.physicalSpaceId;
      const physicalSpace = await PhysicalSpace.findByPk(targetPhysicalSpaceId);
      
      // Validar que el espacio físico existe y está activo
      if (!physicalSpace || physicalSpace.estado !== 'ACTIVO') {
        return res.status(400).json({ message: 'El espacio físico debe existir y estar activo' });
      }

      // Validar capacidad del espacio físico
      const newNumeroPlazas = numeroPlazas || event.numeroPlazas;
      if (newNumeroPlazas > physicalSpace.capacidad) {
        return res.status(400).json({ message: 'El número de plazas no puede exceder la capacidad del espacio físico' });
      }

      // Determinar nuevas fechas (actualizadas o actuales)
      const newFechaInicio = fechaInicio || event.fechaInicio;
      const newFechaFin = fechaFin || event.fechaFin;

      // Verificar conflictos de horario excluyendo el evento actual
      const conflictingEvents = await Event.findAll({
        where: {
          id: { [Op.ne]: id }, // Excluir el evento que se está actualizando
          physicalSpaceId: targetPhysicalSpaceId,
          cancelado: false,
          [Op.or]: [
            // Mismo patrón de detección de conflictos que en createEvent
            {
              fechaInicio: { [Op.lte]: newFechaInicio },
              fechaFin: { [Op.gt]: newFechaInicio }
            },
            {
              fechaInicio: { [Op.lt]: newFechaFin },
              fechaFin: { [Op.gte]: newFechaFin }
            },
            {
              fechaInicio: { [Op.gte]: newFechaInicio },
              fechaFin: { [Op.lte]: newFechaFin }
            }
          ]
        }
      });

      // Si hay conflictos, devolver error con información detallada
      if (conflictingEvents.length > 0) {
        return res.status(400).json({ 
          message: 'Ya existe un evento programado en ese espacio físico durante el horario seleccionado',
          conflictingEvents: conflictingEvents.map(e => ({
            id: e.id,
            nombre: e.nombre,
            fechaInicio: e.fechaInicio,
            fechaFin: e.fechaFin
          }))
        });
      }

      // Actualizar el evento con los nuevos datos o mantener los existentes
      await event.update({
        nombre: nombre || event.nombre,
        descripcion: descripcion || event.descripcion,
        organizador: organizador || event.organizador,
        numeroPlazas: newNumeroPlazas,
        categoria: categoria || event.categoria,
        fechaInicio: newFechaInicio,
        fechaFin: newFechaFin,
        physicalSpaceId: targetPhysicalSpaceId
      });

      // Obtener el evento actualizado con información del espacio físico
      const updatedEvent = await Event.findByPk(id, {
        include: PhysicalSpace
      });

      res.json({
        message: 'Evento actualizado exitosamente',
        event: updatedEvent
      });
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Eliminar evento permanentemente de la base de datos
  deleteEvent: async (req, res) => {
    try {
      const { id } = req.params;
      const event = await Event.findByPk(id);

      if (!event) {
        return res.status(404).json({ message: 'Evento no encontrado' });
      }

      // Eliminar físicamente el evento de la base de datos
      await event.destroy();
      res.json({ message: 'Evento eliminado exitosamente' });
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Filtrar eventos por categoría específica
  getEventsByCategory: async (req, res) => {
    try {
      const { categoria } = req.params;
      const events = await Event.findAll({
        where: { categoria },
        include: PhysicalSpace // Incluir información del espacio físico
      });
      res.json(events);
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Obtener solo eventos activos (no cancelados)
  getActiveEvents: async (req, res) => {
    try {
      const events = await Event.findAll({
        where: { cancelado: false }, // Filtrar eventos no cancelados
        include: PhysicalSpace
      });
      res.json(events);
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Cancelar evento y todas sus reservas asociadas
  cancelEvent: async (req, res) => {
    try {
      const { id } = req.params;
      const event = await Event.findByPk(id);

      if (!event) {
        return res.status(404).json({ message: 'Evento no encontrado' });
      }

      // Validar que el evento aún no ha comenzado
      const now = new Date();
      if (new Date(event.fechaInicio) <= now) {
        return res.status(400).json({ 
          message: 'No se puede cancelar un evento que ya ha comenzado o cuya fecha de inicio ya pasó' 
        });
      }

      // Cancelar automáticamente todas las reservas activas del evento
      await Reservation.update(
        { 
          cancelada: true, 
          fechaCancelacion: now // Registrar momento de cancelación
        },
        {
          where: {
            eventId: id,
            cancelada: false // Solo cancelar reservas que estén activas
          }
        }
      );

      // Marcar el evento como cancelado
      await event.update({ cancelado: true });

      res.json({
        message: 'Evento cancelado exitosamente. Se han anulado todas las reservas asociadas.',
        event
      });
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Obtener eventos con filtros avanzados para búsqueda de usuarios
  getEventsWithFilters: async (req, res) => {
    try {
      // Extraer parámetros de consulta con valores por defecto
      const { 
        categoria, 
        organizador, 
        espacioNombre, 
        direccion, 
        capacidadMin, 
        capacidadMax,
        plazasLibresMin,
        fechaInicioDesde,
        fechaInicioHasta,
        soloActivos = 'true' // Por defecto mostrar solo eventos activos
      } = req.query;

      // Construir condiciones de filtrado para eventos
      let whereEvent = {};
      let whereSpace = {};

      // Aplicar filtros de eventos
      if (categoria) whereEvent.categoria = categoria;
      if (organizador) whereEvent.organizador = { [Op.iLike]: `%${organizador}%` }; // Búsqueda parcial insensible a mayúsculas
      if (soloActivos === 'true') whereEvent.cancelado = false;
      
      // Filtros de fecha de inicio
      if (fechaInicioDesde) whereEvent.fechaInicio = { [Op.gte]: fechaInicioDesde };
      if (fechaInicioHasta) {
        whereEvent.fechaInicio = whereEvent.fechaInicio 
          ? { ...whereEvent.fechaInicio, [Op.lte]: fechaInicioHasta } // Combinar con filtro anterior
          : { [Op.lte]: fechaInicioHasta };
      }

      // Aplicar filtros de espacios físicos
      if (espacioNombre) whereSpace.nombre = { [Op.iLike]: `%${espacioNombre}%` };
      if (direccion) whereSpace.direccion = { [Op.iLike]: `%${direccion}%` };
      if (capacidadMin) whereSpace.capacidad = { [Op.gte]: capacidadMin };
      if (capacidadMax) {
        whereSpace.capacidad = whereSpace.capacidad 
          ? { ...whereSpace.capacidad, [Op.lte]: capacidadMax }
          : { [Op.lte]: capacidadMax };
      }

      // Ejecutar consulta con filtros aplicados
      const events = await Event.findAll({
        where: whereEvent,
        include: [
          {
            model: PhysicalSpace,
            where: Object.keys(whereSpace).length > 0 ? whereSpace : undefined // Solo aplicar filtros si existen
          },
          {
            model: Reservation,
            required: false, // LEFT JOIN
            where: { cancelada: false } // Solo contar reservas activas
          }
        ]
      });

      // Calcular disponibilidad de plazas para cada evento
      const eventsWithAvailability = events.map(event => {
        // Sumar plazas reservadas de todas las reservas activas
        const reservedPlaces = event.Reservations?.reduce((sum, res) => sum + res.numeroPlazas, 0) || 0;
        const availablePlaces = event.numeroPlazas - reservedPlaces;
        
        return {
          ...event.toJSON(),
          availablePlaces, // Plazas disponibles
          reservedPlaces   // Plazas ya reservadas
        };
      });

      // Aplicar filtro de plazas libres mínimas si se especifica
      let filteredEvents = eventsWithAvailability;
      if (plazasLibresMin) {
        filteredEvents = eventsWithAvailability.filter(event => 
          event.availablePlaces >= parseInt(plazasLibresMin)
        );
      }

      res.json(filteredEvents);
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },
};

module.exports = eventController;