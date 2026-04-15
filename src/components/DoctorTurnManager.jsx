// src/components/DoctorTurnManager.jsx
import React, { useMemo, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import './DoctorTurnManager.css';

function DoctorTurnManager({ combinedTurns }) {
  const [loading, setLoading] = useState(false);

  const currentTurn = useMemo(() => combinedTurns.find((turn) => turn.status === 'calling') ?? null, [combinedTurns]);
  const nextWaitingTurn = useMemo(() => {
    return (
      combinedTurns
        .filter((turn) => turn.status === 'waiting')
        .sort((a, b) => a.turnNumber - b.turnNumber)[0] ?? null
    );
  }, [combinedTurns]);

  const handleNextTurn = async () => {
    if (!currentTurn && !nextWaitingTurn) return;

    setLoading(true);
    try {
      if (currentTurn) {
        await updateDoc(doc(db, 'turns', currentTurn.id), { status: 'completed' });
      }

      if (nextWaitingTurn) {
        await updateDoc(doc(db, 'turns', nextWaitingTurn.id), { status: 'calling' });
      } else {
        alert('No hay más pacientes en la cola.');
      }
    } catch (err) {
      console.error('Error al avanzar turno:', err?.message || err);
      alert('No se pudo avanzar al siguiente turno.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="turnmgr-card">
      <div className="turnmgr-inner">
        <div className="turnmgr-grid">
          <div className="turnmgr-box">
            <h3 className="turnmgr-boxTitle">Paciente actual</h3>
            {currentTurn ? (
              <div className="turnmgr-main">
                <p>Turno #{currentTurn.turnNumber}</p>
                <p>
                  {currentTurn.patientDetails.firstName} {currentTurn.patientDetails.lastName}
                </p>
                <p className="turnmgr-muted">{currentTurn.patientDetails.reasonForVisit || '—'}</p>
              </div>
            ) : (
              <div className="turnmgr-main turnmgr-muted">Sin turno en llamada</div>
            )}
          </div>

          <div className="turnmgr-box">
            <h3 className="turnmgr-boxTitle">Siguiente en cola</h3>
            {nextWaitingTurn ? (
              <div className="turnmgr-main">
                <p>Turno #{nextWaitingTurn.turnNumber}</p>
                <p>
                  {nextWaitingTurn.patientDetails.firstName} {nextWaitingTurn.patientDetails.lastName}
                </p>
                <p className="turnmgr-muted">{nextWaitingTurn.patientDetails.reasonForVisit || '—'}</p>
              </div>
            ) : (
              <div className="turnmgr-main turnmgr-muted">Sin pacientes en espera</div>
            )}
          </div>
        </div>

        <div className="turnmgr-actions">
          <button
            className="turnmgr-nextBtn"
            onClick={handleNextTurn}
            disabled={loading || (!currentTurn && !nextWaitingTurn)}
            type="button"
          >
            {loading ? 'Procesando…' : 'Siguiente paciente'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DoctorTurnManager;

