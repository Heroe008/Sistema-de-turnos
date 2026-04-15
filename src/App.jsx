// src/App.jsx
import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'; // Importamos el router
import { onAuthStateChanged } from 'firebase/auth'; // Para detectar cambios de autenticación
import { auth } from './firebase'; // Importamos 'auth'

import HomePage from './components/HomePage';
import Login from './components/Login';
import DoctorDashboard from './components/DoctorDashboard'; // Importamos el nuevo componente DoctorDashboard
import PatientWaitingScreen from './components/PatientWaitingScreen'; // La pantalla de espera

function App() {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Efecto para escuchar el estado de autenticación globalmente
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  if (loadingAuth) {
    return <p style={{ textAlign: 'center', marginTop: '50px' }}>Cargando autenticación...</p>;
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} /> {/* Página de inicio */}
        
        {/* Ruta para el acceso del Doctor */}
        <Route
          path="/doctor"
          element={
            user ? ( // Si el usuario está autenticado, muestra el DoctorDashboard
              <DoctorDashboard user={user} />
            ) : ( // Si no está autenticado, muestra el Login
              <Login onLoginSuccess={setUser} />
            )
          }
        />
        
        {/* Ruta para la Pantalla de Espera del Paciente (no requiere autenticación) */}
        <Route path="/pantalla-espera" element={<PatientWaitingScreen />} />

        {/* Ruta comodín para cualquier otra URL, redirecciona a la Home Page */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
