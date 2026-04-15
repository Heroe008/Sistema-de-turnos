// src/components/DoctorDashboard.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { collection, deleteDoc, doc, onSnapshot, orderBy, query, setDoc, updateDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';

import { auth, db } from '../firebase';
import AddPatientForm from './AddPatientForm';
import DoctorTurnManager from './DoctorTurnManager';
import './DoctorDashboard.css';

function formatTimestamp(ts) {
  try {
    return ts?.toDate?.().toLocaleString() ?? '—';
  } catch {
    return '—';
  }
}

function DoctorDashboard() {
  const [patients, setPatients] = useState([]);
  const [turns, setTurns] = useState([]);
  const [loadingInitialData, setLoadingInitialData] = useState(true);

  const [editingTurn, setEditingTurn] = useState(null);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editPhoneNumber, setEditPhoneNumber] = useState('');
  const [editReasonForVisit, setEditReasonForVisit] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const [busyAction, setBusyAction] = useState(null); // 'reset' | 'logout' | string | null

  const navigate = useNavigate();

  useEffect(() => {
    const qPatients = query(collection(db, 'patients'));
    const unsubscribePatients = onSnapshot(
      qPatients,
      (snapshot) => {
        const patientsList = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        setPatients(patientsList);
      },
      (error) => {
        console.error('Error al escuchar cambios en pacientes:', error);
      },
    );

    return () => unsubscribePatients();
  }, []);

  useEffect(() => {
    const qTurns = query(collection(db, 'turns'), orderBy('turnNumber', 'asc'));
    const unsubscribeTurns = onSnapshot(
      qTurns,
      (snapshot) => {
        const turnsList = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        setTurns(turnsList);
        setLoadingInitialData(false);
      },
      (error) => {
        console.error('Error al escuchar cambios en turnos:', error);
        setLoadingInitialData(false);
      },
    );

    return () => unsubscribeTurns();
  }, []);

  const combinedTurnsData = useMemo(() => {
    return turns
      .filter((turn) => turn.status !== 'completed')
      .map((turn) => {
        const patientDetails = patients.find((p) => p.id === turn.patientId);
        return {
          ...turn,
          patientDetails: patientDetails || { firstName: 'Desconocido', lastName: '', phoneNumber: '', reasonForVisit: '' },
        };
      })
      .sort((a, b) => a.turnNumber - b.turnNumber);
  }, [patients, turns]);

  const hasActiveTurns = combinedTurnsData.length > 0;

  const handleLogout = async () => {
    setBusyAction('logout');
    try {
      await signOut(auth);
      navigate('/');
    } catch (error) {
      console.error('Error al cerrar sesión:', error?.message || error);
      alert('No se pudo cerrar sesión.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetCounter = async () => {
    if (hasActiveTurns) return;

    const ok = window.confirm('¿Reiniciar el contador de turnos a 1? (Solo recomendado cuando no hay turnos activos)');
    if (!ok) return;

    setBusyAction('reset');
    try {
      await setDoc(doc(db, 'settings', 'turnCounter'), { nextTurnNumber: 1 }, { merge: true });
      alert('Contador reiniciado. El próximo paciente será el turno #1.');
    } catch (err) {
      console.error('Error al reiniciar contador:', err?.message || err);
      alert('No se pudo reiniciar el contador.');
    } finally {
      setBusyAction(null);
    }
  };

  const openEdit = (turn) => {
    setEditingTurn(turn);
    setEditFirstName(turn.patientDetails.firstName || '');
    setEditLastName(turn.patientDetails.lastName || '');
    setEditPhoneNumber(turn.patientDetails.phoneNumber || '');
    setEditReasonForVisit(turn.patientDetails.reasonForVisit || '');
  };

  const closeEdit = () => {
    if (editSaving) return;
    setEditingTurn(null);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingTurn?.patientId) return;

    setEditSaving(true);
    try {
      await updateDoc(doc(db, 'patients', editingTurn.patientId), {
        firstName: editFirstName,
        lastName: editLastName,
        phoneNumber: editPhoneNumber,
        reasonForVisit: editReasonForVisit,
      });
      setEditingTurn(null);
    } catch (err) {
      console.error('Error al editar turno/paciente:', err?.message || err);
      alert('No se pudo guardar. Intenta de nuevo.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteTurn = async (turn) => {
    const ok = window.confirm(`¿Eliminar el turno #${turn.turnNumber}? Esta acción no se puede deshacer.`);
    if (!ok) return;

    setBusyAction(`delete:${turn.id}`);
    try {
      await deleteDoc(doc(db, 'turns', turn.id));
      if (turn.patientId) await deleteDoc(doc(db, 'patients', turn.patientId));
    } catch (err) {
      console.error('Error al eliminar turno:', err?.message || err);
      alert('No se pudo eliminar el turno.');
    } finally {
      setBusyAction(null);
    }
  };

  if (loadingInitialData) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-container">
          <div className="dashboard-card">
            <div className="dashboard-cardInner">Cargando datos del consultorio…</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        <div className="dashboard-card">
          <div className="dashboard-cardInner">
            <div className="dashboard-header">
              <h1 className="dashboard-title">Panel del Doctor</h1>

              <div className="dashboard-actions">
                <button
                  className="dashboard-btn"
                  type="button"
                  onClick={handleResetCounter}
                  disabled={busyAction !== null || hasActiveTurns}
                  title={hasActiveTurns ? 'Primero finaliza o elimina los turnos activos' : 'Reinicia el contador a 1'}
                >
                  Reiniciar contador
                </button>
                <button
                  className="dashboard-btn dashboard-btnDanger"
                  type="button"
                  onClick={handleLogout}
                  disabled={busyAction !== null}
                >
                  {busyAction === 'logout' ? 'Cerrando…' : 'Cerrar sesión'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-cardInner">
            <div className="dashboard-grid">
              <div>
                <h2 className="dashboard-sectionTitle">Registrar paciente</h2>
                <AddPatientForm />
              </div>

              <div>
                <h2 className="dashboard-sectionTitle">Gestión de turnos</h2>
                <DoctorTurnManager combinedTurns={combinedTurnsData} />
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-cardInner">
            <h2 className="dashboard-sectionTitle">Turnos activos</h2>

            {combinedTurnsData.length === 0 ? (
              <div>Sin turnos activos.</div>
            ) : (
              <table className="turns-table">
                <thead>
                  <tr>
                    <th>Turno</th>
                    <th>Paciente</th>
                    <th>Estado</th>
                    <th>Motivo</th>
                    <th>Registrado</th>
                    <th style={{ textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {combinedTurnsData.map((turn) => (
                    <tr key={turn.id} className={turn.status === 'calling' ? 'turns-rowCalling' : undefined}>
                      <td>#{turn.turnNumber}</td>
                      <td>
                        {turn.patientDetails.firstName} {turn.patientDetails.lastName}
                        {turn.patientDetails.phoneNumber ? ` · ${turn.patientDetails.phoneNumber}` : ''}
                      </td>
                      <td>{turn.status === 'waiting' ? 'En espera' : 'En llamada'}</td>
                      <td>{turn.patientDetails.reasonForVisit || '—'}</td>
                      <td>{formatTimestamp(turn.patientDetails.registrationDate || turn.createdAt)}</td>
                      <td>
                        <div className="turns-actions">
                          <button
                            className="turns-actionBtn"
                            type="button"
                            onClick={() => openEdit(turn)}
                            disabled={busyAction !== null}
                          >
                            Editar
                          </button>
                          <button
                            className="turns-actionBtn turns-actionDanger"
                            type="button"
                            onClick={() => handleDeleteTurn(turn)}
                            disabled={busyAction !== null}
                          >
                            {busyAction === `delete:${turn.id}` ? 'Eliminando…' : 'Eliminar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {editingTurn ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onMouseDown={closeEdit}>
          <div className="modal-card" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-inner">
              <h3 className="modal-title">Editar turno #{editingTurn.turnNumber}</h3>

              <form onSubmit={handleSaveEdit}>
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label" htmlFor="editFirstName">
                      Nombre
                    </label>
                    <input
                      className="form-input"
                      id="editFirstName"
                      value={editFirstName}
                      onChange={(e) => setEditFirstName(e.target.value)}
                      required
                      disabled={editSaving}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="editLastName">
                      Apellido
                    </label>
                    <input
                      className="form-input"
                      id="editLastName"
                      value={editLastName}
                      onChange={(e) => setEditLastName(e.target.value)}
                      required
                      disabled={editSaving}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="editPhoneNumber">
                      Teléfono
                    </label>
                    <input
                      className="form-input"
                      id="editPhoneNumber"
                      value={editPhoneNumber}
                      onChange={(e) => setEditPhoneNumber(e.target.value)}
                      disabled={editSaving}
                    />
                  </div>

                  <div className="form-field form-fieldFull">
                    <label className="form-label" htmlFor="editReasonForVisit">
                      Motivo
                    </label>
                    <input
                      className="form-input"
                      id="editReasonForVisit"
                      value={editReasonForVisit}
                      onChange={(e) => setEditReasonForVisit(e.target.value)}
                      required
                      disabled={editSaving}
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button className="dashboard-btn" type="button" onClick={closeEdit} disabled={editSaving}>
                    Cancelar
                  </button>
                  <button className="dashboard-btn dashboard-btnPrimary" type="submit" disabled={editSaving}>
                    {editSaving ? 'Guardando…' : 'Guardar cambios'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default DoctorDashboard;

