const { Sequelize, DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const PhysicalSpace = sequelize.define("PhysicalSpace", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  nombre: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  propietario: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  capacidad: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
    },
  },
  direccion: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  estado: {
    type: DataTypes.ENUM('ACTIVO', 'CERRADO'),
    allowNull: false,
    defaultValue: 'ACTIVO',
  },
});

module.exports = PhysicalSpace;