import React, { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import './Login.css';

function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [action, setAction] = useState(null); // 'login' | null
  const isBusy = action !== null;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setAction('login');

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      onLoginSuccess?.(userCredential.user);
    } catch (err) {
      console.error('Error al iniciar sesión:', err?.message || err);
      setError('Error al iniciar sesión. Por favor, verifica tus credenciales.');
    } finally {
      setAction(null);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2 className="auth-title">Iniciar sesión</h2>

        <form className="auth-form" onSubmit={handleLogin}>
          <div className="auth-field">
            <label className="auth-label" htmlFor="email">
              Correo
            </label>
            <input
              className="auth-input"
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ejemplo@correo.com"
              autoComplete="email"
              required
              disabled={isBusy}
            />
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor="password">
              Contraseña
            </label>
            <input
              className="auth-input"
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              disabled={isBusy}
            />
          </div>

          {error ? <p className="auth-message error">{error}</p> : null}

          <button className="auth-submit" type="submit" disabled={isBusy}>
            {action === 'login' ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
