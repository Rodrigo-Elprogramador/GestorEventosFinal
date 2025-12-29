// Importación del framework Express para crear rutas
const express = require("express");
// Creación del router de Express para definir rutas modulares
const router = express.Router();
// Importación del controlador que contiene la lógica de gestión de reservas
const reservationController = require("../controllers/reservationController");
// Importación del middleware de autenticación
const { authenticateToken } = require("../middleware/auth");

// =============================================================================
// RUTAS DE GESTIÓN DE RESERVAS (USUARIOS AUTENTICADOS)
// =============================================================================
// NOTA: Todas las rutas requieren autenticación - solo usuarios logueados

// POST /reservations - Crear nueva reserva para un evento
// Permite a usuarios autenticados reservar plazas en eventos disponibles
// Valida disponibilidad de plazas y fechas del evento
router.post("/reservations", authenticateToken, reservationController.createReservation);

// PATCH /reservations/:id/cancel - Cancelar una reserva específica
// Solo permite cancelar reservas propias y antes del inicio del evento
// Operación de cancelación lógica (no elimina el registro)
router.patch("/reservations/:id/cancel", authenticateToken, reservationController.cancelReservation);

// =============================================================================
// RUTAS DE CONSULTA DE RESERVAS (USUARIOS AUTENTICADOS)
// =============================================================================

// GET /reservations/active - Obtener reservas activas del usuario
// Muestra solo reservas no canceladas de eventos futuros
// Ruta específica colocada ANTES de /reservations para evitar conflictos
router.get("/reservations/active", authenticateToken, reservationController.getActiveReservations);

// GET /reservations/history - Obtener historial completo de reservas
// Incluye reservas activas, canceladas y de eventos pasados
// Útil para revisar el historial completo del usuario
router.get("/reservations/history", authenticateToken, reservationController.getReservationHistory);

// GET /reservations - Obtener todas las reservas del usuario autenticado
// Endpoint general para obtener reservas del usuario actual
router.get("/reservations", authenticateToken, reservationController.getUserReservations);

// Exportar el router para uso en el servidor principal
module.exports = router;