import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import '../css/ExplorarEventos.css';

const Profile = () => {
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    nombre: "",
    apellidos: "",
    email: "",
    birthdate: "",
    password: "",
  });

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const response = await fetch(
          `http://localhost:3000/api/users/${user.id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        if (response.ok) {
          const data = await response.json();
          setFormData({
            nombre: data.data.nombre,
            apellidos: data.data.apellidos,
            email: data.data.email,
            birthdate: formatDate(data.data.birthdate),
            password: "", // Mantener el campo de contraseña en blanco
          });
        } else {
          alert("Error al obtener la información del usuario.");
        }
      } catch (error) {
        console.error(error);
        alert("Error al obtener la información del usuario.");
      }
    };

    fetchUserData();
  }, [user.id, token]);

  const formatDate = (date) => {
    const d = new Date(date);
    const month = `${d.getMonth() + 1}`.padStart(2, "0");
    const day = `${d.getDate()}`.padStart(2, "0");
    const year = d.getFullYear();
    return [year, month, day].join("-");
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(
        `http://localhost:3000/api/users/${user.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(formData),
        }
      );
      if (response.ok) {
        alert("Información del usuario actualizada correctamente.");
      } else {
        alert("Error al actualizar la información del usuario.");
      }
    } catch (error) {
      console.error(error);
      alert("Error al actualizar la información del usuario.");
    }
  };

  return (
    <div className="explorar-eventos">
      <header className="header">
        <div className="header-content">
          <h1>Mi Perfil</h1>
          <div className="header-actions">
            <button 
              onClick={() => navigate('/homeuser')}
              className="btn btn-secondary"
            >
              Volver al Inicio
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="eventos-section">
          <h2>Información Personal</h2>
          <div className="resultados-info">
            <p className="resultados-count">
              Actualiza tu información personal y contraseña
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ maxWidth: '600px' }}>
            <div className="filtros-container">
              <div className="filtro-grupo">
                <label htmlFor="nombre">Nombre</label>
                <input
                  type="text"
                  className="form-input"
                  id="nombre"
                  name="nombre"
                  value={formData.nombre}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="filtro-grupo">
                <label htmlFor="apellidos">Apellidos</label>
                <input
                  type="text"
                  className="form-input"
                  id="apellidos"
                  name="apellidos"
                  value={formData.apellidos}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="filtro-grupo">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  className="form-input"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="filtro-grupo">
                <label htmlFor="birthdate">Fecha de Nacimiento</label>
                <input
                  type="date"
                  className="form-input"
                  id="birthdate"
                  name="birthdate"
                  value={formData.birthdate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="filtro-grupo">
                <label htmlFor="password">Nueva Contraseña</label>
                <input
                  type="password"
                  className="form-input"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Dejar en blanco para mantener la actual"
                />
                <span className="helper-text">
                  Solo completa este campo si deseas cambiar tu contraseña
                </span>
              </div>

              <div className="filtros-actions">
                <button type="submit" className="btn btn-primary btn-full">
                  Actualizar Perfil
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Profile;
