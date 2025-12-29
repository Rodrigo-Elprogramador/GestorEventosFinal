// Importación de dependencias necesarias
const User = require("../models/User"); 
const bcrypt = require("bcryptjs"); // Librería para encriptación de contraseñas

// Obtener todos los usuarios (solo administradores)
exports.getAllUsers = async (req, res) => {
  try {
    // Obtener todos los usuarios excluyendo las contraseñas
    const users = await User.findAll({
      attributes: { exclude: ['password'] }
    });
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Error al obtener los usuarios." });
  }
};

// Crear nuevo usuario (solo administradores)
exports.createUser = async (req, res) => {
  const { nombre, apellidos, email, password, birthdate, role } = req.body;
  
  try {
    // Validar campos obligatorios
    if (!nombre || !apellidos || !email || !password || !birthdate) {
      return res.status(400).json({ 
        success: false, 
        message: "Todos los campos obligatorios deben ser completados." 
      });
    }

    // Encriptar contraseña
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Crear usuario
    const newUser = await User.create({
      nombre,
      apellidos,
      email,
      password: hashedPassword,
      birthdate,
      role: role || 'user'
    });

    // Respuesta sin contraseña
    const userResponse = { ...newUser.toJSON() };
    delete userResponse.password;

    res.status(201).json({ 
      success: true, 
      message: "Usuario creado exitosamente.",
      data: userResponse 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Error al crear el usuario." });
  }
};



// Obtener información de un usuario por ID
exports.getUserById = async (req, res) => {
  const { id } = req.params;
  try {
    // Verificar autorización: usuarios solo pueden ver su propio perfil, admins pueden ver cualquiera
    if (req.user.role !== 'admin' && req.user.id != id) {
      return res.status(403).json({ 
        success: false, 
        message: "No tienes permisos para ver este usuario." 
      });
    }

    // Buscar usuario por su clave primaria (ID)
    const user = await User.findByPk(id, {
      attributes: { exclude: ['password'] } // Excluir contraseña de la respuesta
    });
    
    // Verificar si el usuario existe en la base de datos
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Usuario no encontrado." });
    }
    
    // Respuesta exitosa con los datos del usuario
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    // Log del error para debugging en el servidor
    console.error(error);
    // Respuesta de error genérica al cliente
    res
      .status(500)
      .json({ success: false, message: "Error al obtener el usuario." });
  }
};

// Modificar información de un usuario por ID
exports.updateUserById = async (req, res) => {
  const { id } = req.params;
  const { nombre, apellidos, email, password, birthdate, role } = req.body;
  
  try {
    // Verificar autorización: usuarios solo pueden actualizar su propio perfil
    // Admins pueden actualizar cualquier usuario pero no pueden cambiar roles de otros admins
    if (req.user.role !== 'admin' && req.user.id != id) {
      return res.status(403).json({ 
        success: false, 
        message: "No tienes permisos para actualizar este usuario." 
      });
    }

    // Buscar el usuario a actualizar
    const user = await User.findByPk(id);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Usuario no encontrado." });
    }

    // Restricción adicional: usuarios normales no pueden cambiar su rol
    if (req.user.role !== 'admin' && role && role !== user.role) {
      return res.status(403).json({
        success: false,
        message: "No tienes permisos para cambiar el rol de usuario."
      });
    }

    // Actualizar campos manteniendo valores existentes si no se proporcionan nuevos
    user.nombre = nombre || user.nombre;
    user.apellidos = apellidos || user.apellidos;
    user.email = email || user.email;
    user.birthdate = birthdate || user.birthdate;
    
    // Solo admins pueden cambiar roles
    if (req.user.role === 'admin' && role) {
      user.role = role;
    }

    // Si se proporciona una nueva contraseña, encriptarla antes de guardar
    if (password) {
      const saltRounds = 10;
      user.password = await bcrypt.hash(password, saltRounds);
    }

    // Guardar cambios en la base de datos
    await user.save();

    // Respuesta sin contraseña
    const userResponse = { ...user.toJSON() };
    delete userResponse.password;

    res.status(200).json({ success: true, data: userResponse });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Error al actualizar el usuario." });
  }
};
