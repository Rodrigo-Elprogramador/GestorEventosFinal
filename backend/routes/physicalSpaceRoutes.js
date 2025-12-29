// Importación del framework Express para crear rutas
const express = require("express");
// Creación del router de Express para definir rutas modulares
const router = express.Router();
// Importación del controlador que contiene la lógica de gestión de espacios físicos
const physicalSpaceController = require("../controllers/physicalSpaceController");
// Importación de middlewares de autenticación y autorización
const { authenticateToken, requireAdmin } = require("../middleware/auth");

// =============================================================================
// RUTAS DE ESPACIOS FÍSICOS
// =============================================================================
// NOTA: Orden importante - rutas específicas antes que rutas con parámetros

// GET /physical-spaces/active - Obtener solo espacios físicos activos
// Ruta específica colocada ANTES de /:id para evitar conflictos de routing
// Solo requiere autenticación (cualquier usuario puede ver espacios activos)
router.get("/physical-spaces/active", authenticateToken, physicalSpaceController.getActivePhysicalSpaces);

// =============================================================================
// RUTAS DE ADMINISTRACIÓN (SOLO ADMINISTRADORES)
// =============================================================================

// POST /physical-spaces - Crear nuevo espacio físico
// Requiere autenticación + permisos de administrador
router.post("/physical-spaces", authenticateToken, requireAdmin, physicalSpaceController.createPhysicalSpace);

// PUT /physical-spaces/:id - Actualizar espacio físico completo
// Requiere autenticación + permisos de administrador
router.put("/physical-spaces/:id", authenticateToken, requireAdmin, physicalSpaceController.updatePhysicalSpace);

// DELETE /physical-spaces/:id - Eliminar espacio físico permanentemente
// Requiere autenticación + permisos de administrador
router.delete("/physical-spaces/:id", authenticateToken, requireAdmin, physicalSpaceController.deletePhysicalSpace);

// PATCH /physical-spaces/:id/close - Cerrar temporalmente un espacio físico
// Cambia estado a 'CERRADO' si no tiene eventos activos
// Requiere autenticación + permisos de administrador
router.patch("/physical-spaces/:id/close", authenticateToken, requireAdmin, physicalSpaceController.closePhysicalSpace);

// =============================================================================
// RUTAS DE CONSULTA (USUARIOS AUTENTICADOS)
// =============================================================================

// GET /physical-spaces - Obtener todos los espacios físicos
// Solo requiere autenticación (cualquier usuario logueado)
router.get("/physical-spaces", authenticateToken, physicalSpaceController.getAllPhysicalSpaces);

// GET /physical-spaces/:id - Obtener espacio físico específico por ID
// Consulta individual con detalles completos del espacio
// Solo requiere autenticación
router.get("/physical-spaces/:id", authenticateToken, physicalSpaceController.getPhysicalSpaceById);

// Exportar el router para uso en el servidor principal
module.exports = router;