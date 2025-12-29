// config/db.js
const { Sequelize } = require("sequelize");

const sequelize = new Sequelize("GestorEvento", "root", "1234", {
  host: "localhost",
  dialect: "mysql",
});

sequelize
  .authenticate()
  .then(() => console.log("Conectado a la base de datos."))
  .catch((err) => console.error("Error al conectar a la base de datos:", err));

module.exports = sequelize;
