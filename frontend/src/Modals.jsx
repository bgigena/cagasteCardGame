import React from 'react';
import './modals.css';

/**
 * Modal de Resultados de Mano
 * Aparece cuando el estado es HAND_END y muestra cuánto predijo cada jugador y cuántas bazas ganó.
 */
export function HandResultModal({ gameState, onClose }) {
  if (!gameState || gameState.state !== 'HAND_END') return null;

  const pointsEarned = {};
  for (const p of gameState.players) {
    const pred = gameState.predictions[p.id];
    const won = gameState.tricksWon[p.id];
    if (pred === won) {
      pointsEarned[p.id] = pred === 0 ? 2 : pred + 3;
    } else {
      pointsEarned[p.id] = 0;
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">🃏 Resultados de la Mano</h2>
        <table className="result-table">
          <thead>
            <tr>
              <th>Jugador</th>
              <th>Predicción</th>
              <th>Bazas</th>
              <th>Puntos</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {gameState.players.map(p => {
              const pred = gameState.predictions[p.id] ?? '—';
              const won = gameState.tricksWon[p.id] ?? 0;
              const pts = pointsEarned[p.id];
              const total = gameState.scores[p.id];
              const hit = pred === won;
              return (
                <tr key={p.id} className={hit ? 'row-hit' : 'row-miss'}>
                  <td>{p.name}</td>
                  <td style={{ textAlign: 'center' }}>{pred}</td>
                  <td style={{ textAlign: 'center' }}>{won}</td>
                  <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                    {hit ? `+${pts}` : '0'}
                  </td>
                  <td style={{ textAlign: 'center' }}>{total}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="modal-hint">La próxima mano comenzará en un momento...</p>
      </div>
    </div>
  );
}

/**
 * Pantalla de Game Over
 */
export function GameOverModal({ gameState, onRestart }) {
  if (!gameState || gameState.state !== 'GAME_OVER') return null;

  const sorted = [...gameState.players].sort(
    (a, b) => gameState.scores[b.id] - gameState.scores[a.id]
  );
  const winner = sorted[0];

  return (
    <div className="modal-overlay">
      <div className="modal-box gameover-box">
        <div className="winner-crown">🏆</div>
        <h1 className="winner-name">{winner.name}</h1>
        <p className="winner-subtitle">¡Ganó la partida con {gameState.scores[winner.id]} puntos!</p>

        <h3 style={{ marginTop: '24px', marginBottom: '8px', color: '#ccc' }}>Tabla Final</h3>
        <table className="result-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Jugador</th>
              <th>Puntos</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p, i) => (
              <tr key={p.id} className={i === 0 ? 'row-hit' : ''}>
                <td style={{ textAlign: 'center' }}>{i + 1}</td>
                <td>{p.name}</td>
                <td style={{ textAlign: 'center', fontWeight: 'bold' }}>{gameState.scores[p.id]}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <button className="restart-btn" onClick={onRestart}>🔄 Nueva Partida</button>
      </div>
    </div>
  );
}
