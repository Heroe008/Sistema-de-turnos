// src/components/AddPatientForm.jsx
import React, { useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import './AddPatientForm.css';

function AddPatientForm() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    try {
      const turnsCollectionRef = collection(db, 'turns');
      const counterRef = doc(db, 'settings', 'turnCounter');

      // Fallback (solo si el contador todavía no existe): obtener el turnNumber más alto.
      const lastTurnQuery = query(turnsCollectionRef, orderBy('turnNumber', 'desc'), limit(1));
      const lastTurnSnap = await getDocs(lastTurnQuery);
      let fallbackNextTurnNumber = 1;
      if (!lastTurnSnap.empty) {
        const lastTurn = lastTurnSnap.docs[0].data();
        if (typeof lastTurn.turnNumber === 'number') fallbackNextTurnNumber = lastTurn.turnNumber + 1;
      }

      const nextTurnNumber = await runTransaction(db, async (transaction) => {
        const counterSnap = await transaction.get(counterRef);

        let current = fallbackNextTurnNumber;
        if (counterSnap.exists()) {
          const data = counterSnap.data();
          current = typeof data.nextTurnNumber === 'number' ? data.nextTurnNumber : fallbackNextTurnNumber;
        }

        transaction.set(counterRef, { nextTurnNumber: current + 1 }, { merge: true });
        return current;
      });

      const newPatientData = {
        firstName,
        lastName,
        phoneNumber,
        reasonForVisit,
        registrationDate: serverTimestamp(),
        turnNumber: nextTurnNumber,
      };
      const patientRef = await addDoc(collection(db, 'patients'), newPatientData);

      const newTurnData = {
        patientId: patientRef.id,
        turnNumber: nextTurnNumber,
        status: 'waiting',
        createdAt: serverTimestamp(),
      };
      await addDoc(turnsCollectionRef, newTurnData);

      setMessage(`Paciente ${firstName} ${lastName} con turno #${nextTurnNumber} registrado.`);
      setFirstName('');
      setLastName('');
      setPhoneNumber('');
      setReasonForVisit('');
    } catch (err) {
      console.error('Error al registrar paciente:', err?.message || err);
      setError('Error al registrar el paciente. Verifica tu conexión e intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-card">
      <div className="add-cardInner">
        <form className="add-form" onSubmit={handleSubmit}>
          <div className="add-field">
            <label className="add-label" htmlFor="firstName">
              Nombre
            </label>
            <input
              className="add-input"
              type="text"
              id="firstName"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className="add-field">
            <label className="add-label" htmlFor="lastName">
              Apellido
            </label>
            <input
              className="add-input"
              type="text"
              id="lastName"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className="add-field">
            <label className="add-label" htmlFor="phoneNumber">
              Teléfono
            </label>
            <input
              className="add-input"
              type="tel"
              id="phoneNumber"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className="add-field">
            <label className="add-label" htmlFor="reasonForVisit">
              Motivo
            </label>
            <input
              className="add-input"
              type="text"
              id="reasonForVisit"
              value={reasonForVisit}
              onChange={(e) => setReasonForVisit(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          {error ? <p className="add-message error">{error}</p> : null}
          {message ? <p className="add-message success">{message}</p> : null}

          <button className="add-submit" type="submit" disabled={loading}>
            {loading ? 'Registrando…' : 'Registrar paciente'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AddPatientForm;

