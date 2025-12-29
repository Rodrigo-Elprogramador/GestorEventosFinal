// Importación de todos los modelos de la aplicación
const User = require('./User');               // Modelo de usuarios del sistema
const Event = require('./Event');             // Modelo de eventos organizados
const PhysicalSpace = require('./PhysicalSpace'); // Modelo de espacios físicos disponibles
const Reservation = require('./Reservation'); // Modelo de reservas de usuarios para eventos

// =============================================================================
// DEFINICIÓN DE RELACIONES ENTRE MODELOS (ASOCIACIONES DE SEQUELIZE)
// =============================================================================

// Relación: Event <-> PhysicalSpace (Muchos a Uno)
// Un evento pertenece a un espacio físico específico
Event.belongsTo(PhysicalSpace, { foreignKey: 'physicalSpaceId' });
// Un espacio físico puede albergar múltiples eventos
PhysicalSpace.hasMany(Event, { foreignKey: 'physicalSpaceId' });

// Relación: Reservation <-> User (Muchos a Uno)  
// Una reserva pertenece a un usuario específico
Reservation.belongsTo(User, { foreignKey: 'userId' });
// Un usuario puede tener múltiples reservas
User.hasMany(Reservation, { foreignKey: 'userId' });

// Relación: Reservation <-> Event (Muchos a Uno)
// Una reserva pertenece a un evento específico  
Reservation.belongsTo(Event, { foreignKey: 'eventId' });
// Un evento puede tener múltiples reservas
Event.hasMany(Reservation, { foreignKey: 'eventId' });

// =============================================================================
// EXPORTACIÓN DE MODELOS
// =============================================================================
// Exportar todos los modelos para uso centralizado en la aplicación
module.exports = {
  User,           // Modelo de usuarios
  Event,          // Modelo de eventos
  PhysicalSpace,  // Modelo de espacios físicos
  Reservation     // Modelo de reservas
};