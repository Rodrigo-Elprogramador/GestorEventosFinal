// Importación de modelos necesarios para las operaciones de reservas
const Reservation = require('../models/Reservation'); // Modelo para gestionar reservas
const Event = require('../models/Event'); // Modelo de eventos para validaciones
const PhysicalSpace = require('../models/PhysicalSpace'); // Modelo de espacios físicos
const User = require('../models/User'); // Modelo de usuarios
const { Op } = require('sequelize'); // Operadores de consulta de Sequelize

const reservationController = {
  // Crear una nueva reserva para un evento específico
  createReservation: async (req, res) => {
    try {
      // Extraer datos del cuerpo de la petición y del usuario autenticado
      const { eventId, numeroPlazas } = req.body;
      const userId = req.user.id; // ID del usuario viene del middleware de autenticación

      // Validación de campos obligatorios
      if (!eventId || !numeroPlazas) {
        return res.status(400).json({ message: 'ID del evento y número de plazas son requeridos' });
      }

      // Verificar que el evento existe e incluir información del espacio físico
      const event = await Event.findByPk(eventId, {
        include: PhysicalSpace
      });

      if (!event) {
        return res.status(404).json({ message: 'Evento no encontrado' });
      }

      // Verificar que el evento no está cancelado
      if (event.cancelado) {
        return res.status(400).json({ message: 'No se puede reservar en un evento cancelado' });
      }

      // Verificar que la fecha actual es anterior a la fecha de fin del evento
      const now = new Date();
      if (now >= new Date(event.fechaFin)) {
        return res.status(400).json({ message: 'No se puede reservar en un evento que ya ha finalizado' });
      }

      // Calcular plazas ocupadas sumando todas las reservas activas (no canceladas)
      const reservedPlaces = await Reservation.sum('numeroPlazas', {
        where: {
          eventId,
          cancelada: false // Solo contar reservas que no están canceladas
        }
      }) || 0; // Si no hay reservas, el resultado es 0

      // Calcular plazas disponibles restando las ocupadas del total del evento
      const availablePlaces = event.numeroPlazas - reservedPlaces;

      // Verificar que quedan plazas libres suficientes para la nueva reserva
      if (numeroPlazas > availablePlaces) {
        return res.status(400).json({ 
          message: `No hay suficientes plazas disponibles. Plazas libres: ${availablePlaces}`,
          availablePlaces
        });
      }

      // Crear la nueva reserva en la base de datos
      const reservation = await Reservation.create({
        userId,
        eventId,
        numeroPlazas
        // fechaReserva se establece automáticamente por el modelo
        // cancelada es false por defecto
      });

      // Obtener la reserva creada con todos los detalles relacionados
      const reservationWithDetails = await Reservation.findByPk(reservation.id, {
        include: [
          { model: Event, include: PhysicalSpace }, // Evento con su espacio físico
          { model: User, attributes: { exclude: ['password'] } } // Usuario sin contraseña
        ]
      });

      // Respuesta exitosa con la reserva completa
      res.status(201).json({
        message: 'Reserva creada exitosamente',
        reservation: reservationWithDetails
      });
    } catch (error) {
      // Manejo de errores del servidor
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Cancelar una reserva existente del usuario autenticado
  cancelReservation: async (req, res) => {
    try {
      const { id } = req.params; // ID de la reserva a cancelar
      const userId = req.user.id; // ID del usuario autenticado

      // Buscar la reserva que pertenezca al usuario autenticado
      const reservation = await Reservation.findOne({
        where: { id, userId }, // Solo reservas del usuario actual
        include: Event // Incluir datos del evento para validaciones
      });

      // Verificar que la reserva existe y pertenece al usuario
      if (!reservation) {
        return res.status(404).json({ message: 'Reserva no encontrada' });
      }

      // Verificar que la reserva no está ya cancelada
      if (reservation.cancelada) {
        return res.status(400).json({ message: 'La reserva ya está cancelada' });
      }

      // Verificar que la fecha de inicio del evento es posterior a la fecha actual
      // No se permite cancelar reservas de eventos que ya comenzaron
      const now = new Date();
      if (new Date(reservation.Event.fechaInicio) <= now) {
        return res.status(400).json({ 
          message: 'No se puede cancelar una reserva cuando el evento ya ha comenzado' 
        });
      }

      // Actualizar la reserva marcándola como cancelada
      await reservation.update({
        cancelada: true,
        fechaCancelacion: now // Registrar momento de la cancelación
      });

      res.json({
        message: 'Reserva cancelada exitosamente',
        reservation
      });
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Obtener todas las reservas activas del usuario autenticado
  getActiveReservations: async (req, res) => {
    try {
      const userId = req.user.id;
      const now = new Date();

      // Buscar reservas activas (no canceladas) de eventos futuros
      const activeReservations = await Reservation.findAll({
        where: {
          userId,
          cancelada: false // Solo reservas no canceladas
        },
        include: [
          {
            model: Event,
            where: {
              fechaInicio: { [Op.gt]: now } // Solo eventos que aún no han comenzado
            },
            include: PhysicalSpace // Incluir información del espacio físico
          }
        ]
      });

      res.json(activeReservations);
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Obtener el historial completo de reservas del usuario
  getReservationHistory: async (req, res) => {
    try {
      const userId = req.user.id;

      // Obtener todas las reservas del usuario (activas y canceladas)
      const reservationHistory = await Reservation.findAll({
        where: { userId },
        include: [
          { model: Event, include: PhysicalSpace }, // Evento con espacio físico
          { model: User, attributes: { exclude: ['password'] } } // Usuario sin contraseña
        ],
        order: [['fechaReserva', 'DESC']] // Ordenar por fecha de reserva (más recientes primero)
      });

      res.json(reservationHistory);
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },

  // Obtener todas las reservas del usuario autenticado (método alternativo)
  getUserReservations: async (req, res) => {
    try {
      const userId = req.user.id; // ID del usuario autenticado

      // Consultar todas las reservas del usuario
      const reservations = await Reservation.findAll({
        where: { userId },
        include: [
          { model: Event, include: PhysicalSpace } // Evento con información del espacio
        ],
        order: [['fechaReserva', 'DESC']] // Ordenar por fecha descendente
      });

      res.json(reservations);
    } catch (error) {
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  }
};

// Exportar el controlador para uso en las rutas
module.exports = reservationController;