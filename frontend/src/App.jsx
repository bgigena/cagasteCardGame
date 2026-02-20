import { useState } from 'react'
import { useGameStore } from './store.js'
import { Scoreboard } from './Scoreboard.jsx'
import { HandResultModal, GameOverModal } from './Modals.jsx'

function App() {
  const { joined, error, connect, startSolo, restart, players, setReady, gameState, privateHand, makePrediction, playCard } = useGameStore();
  const [roomInput, setRoomInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [soloName, setSoloName] = useState('');
  const [botCount, setBotCount] = useState(3);
  const [localPred, setLocalPred] = useState(0);

  const handleJoin = (e) => {
    e.preventDefault();
    if (roomInput && nameInput) connect(roomInput, nameInput);
  };

  const handleSolo = (e) => {
    e.preventDefault();
    if (!soloName) return;
    const roomId = `solo-${Date.now()}`;
    startSolo(roomId, soloName, botCount);
  };

  const getSeatPosition = (index, total) => {
    const angle = (index / total) * Math.PI * 2 + Math.PI / 2;
    const radiusX = 45;
    const radiusY = 45;
    return {
      left: `${50 + Math.cos(angle) * radiusX}% `,
      top: `${50 + Math.sin(angle) * radiusY}% `
    };
  };

  if (!joined) {
    return (
      <div className="lobby-container">
        <h1>La Predicción</h1>
        <div style={{ display: 'flex', gap: '40px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '20px' }}>

          {/* Solo Play */}
          <div style={{ background: 'rgba(255,255,255,0.07)', padding: '28px', borderRadius: '14px', minWidth: '240px' }}>
            <h2 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: '#ffd700' }}>🤖 Jugar Solo vs Bots</h2>
            <form onSubmit={handleSolo} className="lobby-form">
              <input placeholder="Tu Nombre" value={soloName} onChange={e => setSoloName(e.target.value)} required />
              <label style={{ fontSize: '0.85rem', color: '#ccc', marginTop: '8px' }}>
                Cantidad de Bots: <strong>{botCount}</strong>
              </label>
              <input type="range" min="1" max="9" value={botCount} onChange={e => setBotCount(Number(e.target.value))}
                style={{ width: '100%', margin: '4px 0 12px 0' }} />
              <button type="submit" style={{ background: '#ffd700', color: '#111' }}>¡Jugar!</button>
            </form>
          </div>

          {/* Multiplayer */}
          <div style={{ background: 'rgba(255,255,255,0.07)', padding: '28px', borderRadius: '14px', minWidth: '240px' }}>
            <h2 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: '#4fc3f7' }}>🌐 Multijugador</h2>
            <form onSubmit={handleJoin} className="lobby-form">
              <input placeholder="Tu Nombre" value={nameInput} onChange={e => setNameInput(e.target.value)} required />
              <input placeholder="ID de la Sala" value={roomInput} onChange={e => setRoomInput(e.target.value)} required />
              <button type="submit">Entrar</button>
            </form>
          </div>
        </div>
        {error && <p className="error" style={{ marginTop: '20px' }}>{error}</p>}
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

      {/* Modales de resultados */}
      <HandResultModal gameState={gameState} onClose={() => { }} />
      <GameOverModal gameState={gameState} onRestart={restart} />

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
              const isMe = myPlayerInfo && p.id === myPlayerInfo.id;
              const handSize = gameState.handSizes ? gameState.handSizes[p.id] : 0;

              let displayCard = null;
              if (playedCard) {
                displayCard = (
                  <img
                    src={`/cards/${playedCard.suit}-${playedCard.value}.png`}
                    alt={`${playedCard.value} de ${playedCard.suit}`}
                    style={{ position: 'absolute', top: '-105px', left: '50%', transform: 'translateX(-50%)', width: '60px', borderRadius: '4px', boxShadow: '0 2px 8px rgba(0,0,0,0.7)' }}
                  />
                );
              }

              let opponentHand = null;
              if (!isMe && handSize > 0) {
                opponentHand = (
                  <div style={{ display: 'flex', flexDirection: 'row', position: 'absolute', bottom: '-45px', left: '50%', transform: 'translateX(-50%)' }}>
                    {Array.from({ length: handSize }).map((_, i) => (
                      <div key={i} className="card-back" style={{ marginLeft: i > 0 ? '-20px' : '0' }}></div>
                    ))}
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
                  {opponentHand}
                </div>
              );
            })}
          </div>

          <div className="my-hand-container">
            {gameState.state === 'PREDICTING' && (
              <div style={{ background: 'rgba(0,0,0,0.8)', padding: '15px', borderRadius: '10px', marginRight: '30px', zIndex: 20 }}>
                {gameState.turnIndex === gameState.players.findIndex(p => p.id === myPlayerInfo.id) ? (
                  <>
                    <h3 style={{ margin: '0 0 10px 0' }}>Tu turno de predecir:</h3>
                    {gameState.forbiddenPrediction !== null && (
                      <p style={{ color: '#ff9800', margin: '0 0 10px 0', fontSize: '0.9rem' }}>
                        Prohibido elegir: <strong>{gameState.forbiddenPrediction}</strong>
                      </p>
                    )}
                    <input type="number" min="0" max={gameState.cardsToDeal} value={localPred} onChange={e => setLocalPred(parseInt(e.target.value))} style={{ width: '50px', marginRight: '10px', padding: '5px', fontSize: '1rem' }} />
                    <button onClick={() => makePrediction(localPred)} style={{ padding: '5px 10px', fontSize: '1rem' }}>Predecir</button>
                    {error && <p style={{ color: '#ff4c4c', margin: '10px 0 0 0', maxWidth: '200px', fontSize: '0.8rem' }}>{error}</p>}
                  </>
                ) : (
                  <h3 style={{ margin: '0' }}>Esperando a que {gameState.players[gameState.turnIndex]?.name} prediga...</h3>
                )}
              </div>
            )}

            {privateHand.map(card => (
              <img
                key={card.id}
                src={`/cards/${card.suit}-${card.value}.png`}
                alt={`${card.value} de ${card.suit}`}
                className="card"
                onClick={() => playCard(card.id)}
              />
            ))}
          </div>
        </main>
      )}
    </div>
  )
}

export default App
