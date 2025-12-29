const { Sequelize, DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const PhysicalSpace = require("./PhysicalSpace");

const Event = sequelize.define("Event", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  nombre: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  organizador: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  numeroPlazas: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
    },
  },
  categoria: {
    type: DataTypes.ENUM('ACADEMICOS', 'CULTURALES', 'ENTRETENIMIENTO', 'DEPORTES', 'OTROS'),
    allowNull: false,
  },
  cancelado: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  fechaInicio: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  fechaFin: {
    type: DataTypes.DATE,
    allowNull: false,
    validate: {
      isAfterStart(value) {
        if (value <= this.fechaInicio) {
          throw new Error('La fecha de fin debe ser posterior a la fecha de inicio');
        }
      },
    },
  },
  physicalSpaceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: PhysicalSpace,
      key: "id",
    },
  },
});

// Relación con PhysicalSpace
Event.belongsTo(PhysicalSpace, { foreignKey: 'physicalSpaceId' });
PhysicalSpace.hasMany(Event, { foreignKey: 'physicalSpaceId' });

module.exports = Event;