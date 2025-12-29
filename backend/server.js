// server.js
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const sequelize = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const eventRoutes = require("./routes/eventRoutes");
const physicalSpaceRoutes = require("./routes/physicalSpaceRoutes");
const reservationRoutes = require("./routes/reservationRoutes");

const app = express();

// Middlewares
app.use(cors());
app.use(bodyParser.json());

// Rutas
app.use("/api", authRoutes);
app.use("/api", userRoutes);
app.use("/api", eventRoutes);
app.use("/api", physicalSpaceRoutes);
app.use("/api", reservationRoutes);

// Sincronizar la base de datos y arrancar el servidor
sequelize
  .sync()
  .then(() => {
    app.listen(3000, () => {
      console.log("Servidor corriendo en http://localhost:3000");
    });
  })
  .catch((err) => console.error("Error al sincronizar la base de datos:", err));
