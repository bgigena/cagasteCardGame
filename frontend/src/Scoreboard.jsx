import React from 'react';
import './scoreboard.css';

// Generates an SVG box for a given number of matches (1 to 5)
const MatchGroup = ({ count }) => {
  return (
    <svg width="24" height="24" viewBox="0 0 30 30" style={{ margin: '2px', overflow: 'visible' }}>
      {/* 1: Línea izquierda */}
      {count >= 1 && <line x1="5" y1="5" x2="5" y2="25" stroke="#f4b360" strokeWidth="4" strokeLinecap="round" />}
      {/* 2: Línea superior */}
      {count >= 2 && <line x1="5" y1="5" x2="25" y2="5" stroke="#f4b360" strokeWidth="4" strokeLinecap="round" />}
      {/* 3: Línea derecha */}
      {count >= 3 && <line x1="25" y1="5" x2="25" y2="25" stroke="#f4b360" strokeWidth="4" strokeLinecap="round" />}
      {/* 4: Línea inferior */}
      {count >= 4 && <line x1="25" y1="25" x2="5" y2="25" stroke="#f4b360" strokeWidth="4" strokeLinecap="round" />}
      {/* 5: Diagonal */}
      {count >= 5 && <line x1="5" y1="25" x2="25" y2="5" stroke="#f4b360" strokeWidth="2" strokeLinecap="round" />}
    </svg>
  );
};

const PlayerScore = ({ name, score }) => {
  const groups = [];
  const fullGroups = Math.floor(score / 5);
  const remainder = score % 5;

  for (let i = 0; i < fullGroups; i++) {
    groups.push(<MatchGroup key={`full-${i}`} count={5} />);
  }

  if (remainder > 0) {
    groups.push(<MatchGroup key="remainder" count={remainder} />);
  }

  // Truco scoring is often split in groups of 15 (malas y buenas), but we can just render the groups wrapping.
  // We'll wrap them every 3 groups (15 points) for nice formatting.

  return (
    <div className="score-column">
      <div className="score-name">{name}</div>
      <div className="score-matches">
        {groups.length === 0 ? <span style={{ color: '#666' }}>-</span> : groups}
      </div>
      <div className="score-number">{score} pts</div>
    </div>
  );
};

export const Scoreboard = ({ gameState }) => {
  if (!gameState) return null;

  return (
    <div className="scoreboard-container">
      <div className="scoreboard-title">Puntuación</div>
      <div className="scoreboard-grid">
        {gameState.players.map(p => (
          <PlayerScore key={p.id} name={p.name} score={gameState.scores[p.id]} />
        ))}
      </div>
    </div>
  );
};
