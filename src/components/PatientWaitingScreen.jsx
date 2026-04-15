// src/components/PatientWaitingScreen.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';
import './PatientWaitingScreen.css';

function PatientWaitingScreen() {
  const [patientsMap, setPatientsMap] = useState({});
  const [activeTurns, setActiveTurns] = useState([]);

  const audioRef = useRef(new Audio('/sounds/ding.mp3'));
  const previousCallingTurnIdRef = useRef(null);

  useEffect(() => {
    const qPatients = query(collection(db, 'patients'));
    const unsubscribePatients = onSnapshot(
      qPatients,
      (snapshot) => {
        const nextPatientsMap = {};
        snapshot.forEach((docSnap) => {
          nextPatientsMap[docSnap.id] = { id: docSnap.id, ...docSnap.data() };
        });
        setPatientsMap(nextPatientsMap);
      },
      (error) => {
        console.error('Error al escuchar cambios en pacientes para pantalla de espera:', error);
      },
    );

    return () => unsubscribePatients();
  }, []);

  useEffect(() => {
    const qTurns = query(collection(db, 'turns'), orderBy('turnNumber', 'asc'));
    const unsubscribeTurns = onSnapshot(
      qTurns,
      (snapshot) => {
        const rawTurns = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        setActiveTurns(rawTurns);
      },
      (error) => {
        console.error('Error al escuchar cambios en turnos para pantalla de espera:', error);
      },
    );

    return () => unsubscribeTurns();
  }, []);

  const combinedTurns = useMemo(() => {
    return activeTurns.map((turn) => ({
      ...turn,
      patientDetails: patientsMap[turn.patientId] || { firstName: 'Paciente', lastName: '' },
    }));
  }, [activeTurns, patientsMap]);

  const currentCallingTurn = useMemo(() => {
    return combinedTurns.find((turn) => turn.status === 'calling') ?? null;
  }, [combinedTurns]);

  const nextWaitingTurns = useMemo(() => {
    return combinedTurns
      .filter((turn) => turn.status === 'waiting')
      .sort((a, b) => a.turnNumber - b.turnNumber)
      .slice(0, 3);
  }, [combinedTurns]);

  useEffect(() => {
    const currentId = currentCallingTurn?.id ?? null;

    if (currentId && currentId !== previousCallingTurnIdRef.current) {
      audioRef.current.play().catch((e) => console.error('Error al reproducir audio:', e));
    }

    previousCallingTurnIdRef.current = currentId;
  }, [currentCallingTurn?.id]);

  return (
    <div className="monitor-page">
      <div className="monitor-layout">
        <div>
          <h2 className="monitor-leftTitle">Lista de espera:</h2>

          <div className="monitor-list">
            {nextWaitingTurns.length > 0 ? (
              nextWaitingTurns.map((turn) => (
                <div key={turn.id} className="monitor-pill">
                  <div className="monitor-pillText">
                    <div>Turno #{turn.turnNumber}</div>
                    <div>
                      {turn.patientDetails.firstName} {turn.patientDetails.lastName}
                    </div>
                    <div>{turn.patientDetails.reasonForVisit || '—'}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="monitor-pill">
                <div className="monitor-pillText monitor-empty">Sin turnos en espera</div>
              </div>
            )}
          </div>
        </div>

        <div className="monitor-currentCard">
          <h2 className="monitor-currentTitle">Turno Actual:</h2>

          {currentCallingTurn ? (
            <div className="monitor-currentMain">
              <p>Turno #{currentCallingTurn.turnNumber}</p>
              <p>
                {currentCallingTurn.patientDetails.firstName} {currentCallingTurn.patientDetails.lastName}
              </p>
              <p>{currentCallingTurn.patientDetails.reasonForVisit || '—'}</p>
            </div>
          ) : (
            <div className="monitor-currentMain monitor-empty">
              <p>Esperando el primer llamado…</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PatientWaitingScreen;
