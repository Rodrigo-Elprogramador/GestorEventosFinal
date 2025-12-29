// Importación del framework Express para crear rutas
const express = require("express");
// Creación del router de Express para definir rutas modulares
const router = express.Router();
// Importación del controlador que contiene la lógica de gestión de eventos
const eventController = require("../controllers/eventController");
// Importación de middlewares de autenticación y autorización
const { authenticateToken, requireAdmin } = require("../middleware/auth");

// =============================================================================
// RUTAS DE ADMINISTRACIÓN DE EVENTOS (SOLO ADMINISTRADORES)
// =============================================================================

// POST /events - Crear nuevo evento
// Requiere autenticación + permisos de administrador
router.post("/events", authenticateToken, requireAdmin, eventController.createEvent);

// PUT /events/:id - Actualizar evento completo
// Requiere autenticación + permisos de administrador
router.put("/events/:id", authenticateToken, requireAdmin, eventController.updateEvent);

// DELETE /events/:id - Eliminar evento permanentemente
// Requiere autenticación + permisos de administrador
router.delete("/events/:id", authenticateToken, requireAdmin, eventController.deleteEvent);

// PATCH /events/:id/cancel - Cancelar evento (cancelación lógica)
// Requiere autenticación + permisos de administrador
router.patch("/events/:id/cancel", authenticateToken, requireAdmin, eventController.cancelEvent);

// =============================================================================
// RUTAS DE CONSULTA DE EVENTOS (USUARIOS AUTENTICADOS)
// =============================================================================

// GET /events - Obtener todos los eventos
// Solo requiere autenticación (cualquier usuario logueado)
router.get("/events", authenticateToken, eventController.getAllEvents);

// GET /events/search - Buscar eventos con filtros avanzados
// Permite filtrar por categoría, fechas, espacios, etc.
router.get("/events/search", authenticateToken, eventController.getEventsWithFilters);

// GET /events/:id - Obtener evento específico por ID
// Consulta individual de evento con detalles completos
router.get("/events/:id", authenticateToken, eventController.getEventById);

// GET /events/category/:categoria - Filtrar eventos por categoría
// Obtener eventos de una categoría específica (ej: deportes, cultura)
router.get("/events/category/:categoria", authenticateToken, eventController.getEventsByCategory);

// GET /events/active - Obtener solo eventos activos (no cancelados)
// Filtro para mostrar únicamente eventos disponibles
router.get("/events/active", authenticateToken, eventController.getActiveEvents);

// Exportar el router para uso en el servidor principal
module.exports = router;