const bcrypt = require("bcrypt"); // Librería para encriptar contraseñas
const jwt = require("jsonwebtoken"); // Librería para manejar tokens JWT
const User = require("../models/User"); // Modelo de usuario para la base de datos

const authController = {
  // Método para registrar nuevos usuarios
  register: async (req, res) => {
    // Extraer datos del cuerpo de la petición
    const { nombre, apellidos, email, password, birthdate, role } = req.body;

    // Log para debugging - muestra los datos recibidos
    console.log("Datos recibidos:", {
      nombre,
      apellidos,
      email,
      password,
      birthdate,
      role,
    });

    // Validación básica - verificar que la contraseña no esté vacía
    if (!password) {
      return res
        .status(400)
        .json({ success: false, message: "La contraseña es requerida." });
    }

    try {
      // Configurar el nivel de encriptación (10 rondas es un buen balance seguridad/rendimiento)
      const saltRounds = 10;
      // Encriptar la contraseña antes de guardarla en la BD
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      // Crear nuevo usuario en la base de datos
      const newUser = await User.create({
        nombre,
        apellidos,
        email,
        password: hashedPassword, // Guardar contraseña encriptada
        birthdate,
        role,
      });

      // Respuesta exitosa
      res
        .status(201)
        .json({ success: true, message: "Usuario registrado exitosamente." });
    } catch (error) {
      // Manejo de errores (duplicados, problemas de BD, etc.)
      console.error(error);
      res
        .status(500)
        .json({ success: false, message: "Error al registrar el usuario." });
    }
  },

  // Método para autenticar usuarios existentes
  login: async (req, res) => {
    try {
      const { email, password } = req.body;

      // Validar que ambos campos estén presentes
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: "Email y contraseña son requeridos",
        });
      }

      // Buscar usuario en la base de datos por email
      const user = await User.findOne({ where: { email } });
      if (!user) {
        // No revelar si el email existe o no por seguridad
        return res
          .status(401)
          .json({ success: false, message: "Credenciales inválidas" });
      }

      // Comparar contraseña ingresada con la encriptada en BD
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res
          .status(401)
          .json({ success: false, message: "Credenciales inválidas" });
      }

      // Generar token JWT con información del usuario
      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role }, // Payload del token
        process.env.JWT_SECRET || "tu_clave_secreta", // Clave secreta para firmar
        { expiresIn: "24h" } // Token válido por 24 horas
      );

      // Respuesta exitosa con token y datos del usuario (sin contraseña)
      res.json({
        success: true,
        message: "Login exitoso",
        token,
        user: {
          id: user.id,
          nombre: user.nombre,
          apellidos: user.apellidos,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      // Manejo de errores del servidor
      res
        .status(500)
        .json({ success: false, message: "Error interno del servidor" });
    }
  },

  // Método para cerrar sesión (logout)
  logout: (req, res) => {
    // En JWT no hay logout real del lado servidor, se maneja del lado cliente
    // eliminando el token del almacenamiento local
    res.json({ success: true, message: "Logout exitoso" });
  },

  // Método para obtener información del perfil del usuario autenticado
  getProfile: async (req, res) => {
    try {
      // req.user viene del middleware de autenticación
      // Buscar usuario por ID excluyendo la contraseña de la respuesta
      const user = await User.findByPk(req.user.id, {
        attributes: { exclude: ["password"] }, // No incluir contraseña en respuesta
      });
      res.json(user);
    } catch (error) {
      res
        .status(500)
        .json({ success: false, message: "Error interno del servidor" });
    }
  },
};

module.exports = authController;
