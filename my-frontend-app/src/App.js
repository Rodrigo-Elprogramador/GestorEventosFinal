// src/App.js
import React from "react";
import { Route, Routes } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Logout from "./pages/Logout";
import HomeAdmin from './pages/HomeAdmin';
import HomeUser from './pages/HomeUser';
import GestionEspacios from './pages/GestionEspacios';
import GestionEventos from './pages/GestionEventos';
import ExplorarEventos from './pages/ExplorarEventos';
import MisReservas from './pages/MisReservas';
import Profile from './pages/Profile';

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/login" element={<Login />} />
      <Route path="/homeadmin" element={<HomeAdmin />} />
      <Route path="/homeuser" element={<HomeUser />} />
      <Route path="/admin/espacios" element={<GestionEspacios />} />
      <Route path="/admin/eventos" element={<GestionEventos />} />
      <Route path="/eventos" element={<ExplorarEventos />} />
      <Route path="/register" element={<Register />} />
      <Route path="/logout" element={<Logout />} />
      <Route path="/mis-reservas" element={<MisReservas />} />
      <Route path="/profile" element={<Profile />} />
    </Routes>
  );
};

export default App;