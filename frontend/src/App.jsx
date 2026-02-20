import { useState, useMemo } from 'react'
import { useGameStore } from './store.js'
import { Scoreboard } from './Scoreboard.jsx'

function App() {
  const { joined, error, connect, players, setReady, gameState, privateHand, makePrediction, playCard } = useGameStore();
  const [roomInput, setRoomInput] = useState('');
  const [nameInput, setNameInput] = useState('');

  const [localPred, setLocalPred] = useState(0);

  const handleJoin = (e) => {
    e.preventDefault();
    if (roomInput && nameInput) connect(roomInput, nameInput);
  };

  const getSeatPosition = (index, total) => {
    const angle = (index / total) * Math.PI * 2 + Math.PI / 2; // Empezar abajo
    const radiusX = 45; // % del ancho
    const radiusY = 45; // % del alto
    return {
      left: `${50 + Math.cos(angle) * radiusX}% `,
      top: `${50 + Math.sin(angle) * radiusY}% `
    };
  };

  if (!joined) {
    return (
      <div className="lobby-container">
        <h1>La Predicción</h1>
        <form onSubmit={handleJoin} className="lobby-form">
          <input placeholder="Tu Nombre" value={nameInput} onChange={e => setNameInput(e.target.value)} required />
          <input placeholder="ID de la Sala" value={roomInput} onChange={e => setRoomInput(e.target.value)} required />
          <button type="submit">Entrar</button>
          {error && <p className="error">{error}</p>}
        </form>
      </div>
    );
  }

  const myPlayerInfo = players.find(p => p.name === useGameStore.getState().playerName);

  return (
    <div className="game-container">
      <header className="game-header">
        <h1>Sala: {useGameStore.getState().roomId}</h1>
      </header>

      {gameState && <Scoreboard gameState={gameState} />}

      {!gameState ? (
        <div className="waiting-room">
          <h2>Esperando Jugadores...</h2>
          <ul>
            {players.map(p => (
              <li key={p.id}>{p.name} {p.ready ? '✅' : '⏳'} {!p.connected && '(Desconectado)'}</li>
            ))}
          </ul>
          {!myPlayerInfo?.ready && (
            <button onClick={setReady} style={{ padding: '10px 20px', fontSize: '18px' }}>¡Estoy Listo!</button>
          )}
        </div>
      ) : (
        <main className="poker-table-container">
          <div className="poker-table">
            <div className="table-center">
              Mano: {gameState.currentHandIndex + 1} <br />
              Repartidas: {gameState.cardsToDeal} <br />
              <span style={{ fontSize: '1rem', color: '#ffeb3b' }}>{gameState.state}</span>
            </div>

            {/* Renderizar Jugadores */}
            {gameState.players.map((p, index) => {
              const pos = getSeatPosition(index, gameState.players.length);
              const isTurn = gameState.turnIndex === index;
              const playedCardObj = gameState.tableCards.find(tc => tc.playerId === p.id);
              const playedCard = playedCardObj?.card;
              const pred = gameState.predictions[p.id];
              const won = gameState.tricksWon[p.id];

              let displayCard = null;
              if (playedCard) {
                const suitSymbol = { oro: '🪙', copa: '🍷', espada: '🗡️', basto: '🌿' }[playedCard.suit];
                let displayCenter = suitSymbol;
                if (playedCard.value === 10) displayCenter = '👸';
                if (playedCard.value === 11) displayCenter = '🐴';
                if (playedCard.value === 12) displayCenter = '🤴';

                const pintaClass = `pinta-${playedCard.suit}`;
                const suitClass = `suit-${playedCard.suit}`;

                displayCard = (
                  <div style={{ position: 'absolute', top: '-110px', left: '50%', transform: 'translateX(-50%) scale(0.6)' }} className={`card ${pintaClass}`}>
                    <div className={`card-top ${suitClass}`}>{playedCard.value} {suitSymbol}</div>
                    <div className="card-center">{displayCenter}</div>
                    <div className="card-bottom">{playedCard.value} {suitSymbol}</div>
                  </div>
                );
              }

              return (
                <div key={p.id} className="player-seat" style={{ ...pos, border: isTurn ? '3px solid yellow' : 'none' }}>
                  <strong>{p.name}</strong>
                  <div style={{ fontSize: '0.8rem' }}>Pts: {gameState.scores[p.id]}</div>
                  <div style={{ fontSize: '0.8rem', color: '#aaa' }}>
                    {pred !== undefined ? `P: ${pred} | G: ${won}` : 'Pensando...'}
                  </div>
                  {displayCard}
                </div>
              );
            })}
          </div>

          <div className="my-hand-container">
            {gameState.state === 'PREDICTING' && gameState.predictions[myPlayerInfo.id] === undefined && (
              <div style={{ background: 'rgba(0,0,0,0.8)', padding: '15px', borderRadius: '10px', marginRight: '20px' }}>
                <h3>Tu predicción:</h3>
                <input type="number" min="0" max={gameState.cardsToDeal} value={localPred} onChange={e => setLocalPred(parseInt(e.target.value))} style={{ width: '50px', marginRight: '10px' }} />
                <button onClick={() => makePrediction(localPred)}>Predecir</button>
              </div>
            )}

            {privateHand.map(card => {
              const suitSymbol = { oro: '🪙', copa: '🍷', 'espada': '🗡️', basto: '🌿' }[card.suit];
              const isCourtCard = card.value >= 10;
              let displayCenter = suitSymbol;
              if (card.value === 10) displayCenter = '👸'; // Sota
              if (card.value === 11) displayCenter = '🐴'; // Caballo
              if (card.value === 12) displayCenter = '🤴'; // Rey

              const pintaClass = `pinta-${card.suit}`;
              const suitClass = `suit-${card.suit}`;

              return (
                <div key={card.id} className={`card ${pintaClass}`} onClick={() => playCard(card.id)}>
                  <div className={`card-top ${suitClass}`}>{card.value} {suitSymbol}</div>
                  <div className="card-center">{displayCenter}</div>
                  <div className={`card-bottom ${suitClass}`}>{card.value} {suitSymbol}</div>
                </div>
              );
            })}
          </div>
        </main>
      )}
    </div>
  )
}

export default App
