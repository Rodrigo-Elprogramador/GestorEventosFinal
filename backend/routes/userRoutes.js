// Importación del framework Express para crear rutas
const express = require("express");
// Creación del router de Express para definir rutas modulares
const router = express.Router();
// Importación del controlador que contiene la lógica de gestión de usuarios
const userController = require("../controllers/userController");
// Importación de middlewares de autenticación y autorización
const { authenticateToken, requireAdmin } = require("../middleware/auth");

// =============================================================================
// RUTAS PÚBLICAS (SIN AUTENTICACIÓN)
// =============================================================================

// POST /users - Crear nuevo usuario (registro público)
// Permite a cualquier persona registrarse
router.post("/users", userController.createUser);

// =============================================================================
// RUTAS DE ADMINISTRACIÓN DE USUARIOS (SOLO ADMINISTRADORES)
// =============================================================================

// GET /users - Obtener todos los usuarios
// Requiere autenticación + permisos de administrador
router.get("/users", authenticateToken, requireAdmin, userController.getAllUsers);

// =============================================================================
// RUTAS DE CONSULTA Y GESTIÓN DE USUARIOS (USUARIOS AUTENTICADOS)
// =============================================================================

// GET /users/:id - Obtener usuario específico por ID
// Requiere autenticación (usuarios pueden ver su propio perfil, admins pueden ver cualquiera)
router.get("/users/:id", authenticateToken, userController.getUserById);

// PUT /users/:id - Actualizar usuario completo
// Requiere autenticación (usuarios pueden actualizar su propio perfil, admins pueden actualizar cualquiera)
router.put("/users/:id", authenticateToken, userController.updateUserById);

// Exportar el router para uso en el servidor principal
module.exports = router;
