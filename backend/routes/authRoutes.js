// Importación del framework Express para crear rutas
const express = require("express");
// Creación del router de Express para definir rutas modulares
const router = express.Router();
// Importación del controlador que contiene la lógica de autenticación
const authController = require("../controllers/authController");
// Importación del middleware de autenticación para proteger rutas
const { authenticateToken } = require("../middleware/auth");

// =============================================================================
// DEFINICIÓN DE RUTAS DE AUTENTICACIÓN
// =============================================================================

// POST /auth/register - Registro de nuevos usuarios
// Ruta pública: permite a cualquier persona crear una cuenta
router.post("/register", authController.register);

// POST /auth/login - Inicio de sesión de usuarios existentes
// Ruta pública: permite a usuarios registrados autenticarse
router.post("/login", authController.login);

// POST /auth/logout - Cierre de sesión
// Ruta pública: maneja el logout (principalmente del lado cliente con JWT)
router.post("/logout", authController.logout);

// GET /auth/profile - Obtener información del perfil del usuario autenticado
// Ruta protegida: requiere token JWT válido para acceder
// El middleware authenticateToken valida el token antes de ejecutar el controlador
router.get("/profile", authenticateToken, authController.getProfile);

// Exportar el router para uso en el servidor principal
module.exports = router;
