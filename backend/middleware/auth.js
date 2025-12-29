// Importación de dependencias necesarias
const jwt = require('jsonwebtoken'); // Librería para verificar y decodificar tokens JWT
const User = require('../models/User'); // Modelo de usuario para validar existencia

// Middleware para autenticar usuarios mediante tokens JWT
const authenticateToken = async (req, res, next) => {
  // Extraer el header Authorization de la petición HTTP
  const authHeader = req.headers['authorization'];
  // Extraer el token del header (formato: "Bearer <token>")
  const token = authHeader && authHeader.split(' ')[1];

  // Verificar que se proporcionó un token
  if (!token) {
    return res.status(401).json({ message: 'Token de acceso requerido' });
  }

  try {
    // Verificar y decodificar el token JWT usando la clave secreta
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'tu_clave_secreta');
    
    // Buscar el usuario en la base de datos usando el ID del token
    const user = await User.findByPk(decoded.id);
    
    // Verificar que el usuario existe (no fue eliminado después de la emisión del token)
    if (!user) {
      return res.status(401).json({ message: 'Usuario no válido' });
    }

    // Agregar los datos del usuario al objeto request para uso en siguientes middlewares/controladores
    req.user = user;
    // Continuar al siguiente middleware o controlador
    next();
  } catch (error) {
    // Manejar errores de token (expirado, malformado, firma inválida, etc.)
    return res.status(403).json({ message: 'Token no válido' });
  }
};

// Middleware para verificar permisos de administrador
const requireAdmin = (req, res, next) => {
  // Verificar que el usuario autenticado tiene rol de administrador
  // NOTA: Este middleware debe ejecutarse DESPUÉS de authenticateToken
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Acceso denegado. Se requieren permisos de administrador' });
  }
  // Si tiene permisos de admin, continuar al siguiente middleware/controlador
  next();
};

// Exportar los middlewares para uso en las rutas
module.exports = { authenticateToken, requireAdmin };