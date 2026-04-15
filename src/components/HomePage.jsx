// src/components/HomePage.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import './HomePage.css';

function HomePage() {
  return (
    <div className="home-page">
      <div className="home-card">
        <header className="home-header">
          <h1 className="home-title">Sistema de Turnos</h1>
        </header>

        <div className="home-body">
          <div className="home-actions">
            <Link className="home-action" to="/doctor">
              Acceso para Doctores
            </Link>
            <Link className="home-action" to="/pantalla-espera">
              Pantalla de espera
              <br />
              de paciente
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;

