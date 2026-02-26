import { useState, useEffect } from 'react'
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
  const [showRules, setShowRules] = useState(false);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [windowHeight, setWindowHeight] = useState(window.innerHeight);

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
      setWindowHeight(window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
    // Borde exacto de la mesa, ajustado para mobile vs desktop
    const isMobile = windowWidth <= 1024 || windowHeight <= 500;
    const isSmallMobile = windowWidth <= 600;

    let radiusX = 52;
    let radiusY = 54;

    if (isSmallMobile) {
      radiusX = 48;
      radiusY = 48;
    } else if (isMobile) {
      radiusX = 50;
      radiusY = 50;
    }

    return {
      left: `${50 + Math.cos(angle) * radiusX}% `,
      top: `${50 + Math.sin(angle) * radiusY}% `
    };
  };

  if (!joined) {
    return (
      <div className="lobby-container">
        {showRules && (
          <div className="modal-overlay" style={{ zIndex: 1000 }}>
            <div className="modal-content" style={{ maxWidth: '600px', textAlign: 'left' }}>
              <h2>Reglas de La Predicción</h2>
              <ul style={{ fontSize: '1rem', lineHeight: '1.5' }}>
                <li><strong>Objetivo:</strong> Llegar a 45 puntos prediciendo cuántas rondas (bazas) vas a ganar en cada mano.</li>
                <li><strong>Cartas:</strong> Se usan 2 mazos de cartas españolas (96). No importan los palos, solo los números (1 al 12).</li>
                <li><strong>Jerarquía:</strong> La carta más alta gana. A igual número, gana el primero que la tiró en la mesa.</li>
                <li><strong>Puntos:</strong> Si acertás tu predicción clavada, ganás esos puntos + 3 (ej: predigo 2 y gano 2 = 5pts). Si predecís 0 y ganás 0 = 2pts. Si le errás, ¡no sumás nada!</li>
                <li><strong>Progresión:</strong> Se reparten 3, 5, 7, 9 cartas y luego vuelve a bajar.</li>
              </ul>
              <button onClick={() => setShowRules(false)} style={{ marginTop: '20px' }}>Entendido</button>
            </div>
          </div>
        )}

        <button
          onClick={() => setShowRules(true)}
          style={{ position: 'absolute', top: '20px', left: '20px', borderRadius: '50%', width: '40px', height: '40px', fontSize: '1.2rem', fontWeight: 'bold', background: 'var(--accent)', color: 'black', border: 'none', cursor: 'pointer', zIndex: 100 }}
        >
          ?
        </button>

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
        {gameState && (
          <div className="game-info-badge">
            <strong>Mano {gameState.currentHandIndex + 1}</strong>
            <span style={{ opacity: 0.5 }}>|</span>
            Repartidas: {gameState.cardsToDeal}
            <span style={{ opacity: 0.5 }}>|</span>
            <span className="state-badge">{gameState.state}</span>
          </div>
        )}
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
          <div className="predictions-sidebar">
            <table className="predictions-table">
              <thead>
                <tr>
                  <th>JUGADOR</th>
                  <th>PREDICCIÓN</th>
                  <th>GANADAS</th>
                </tr>
              </thead>
              <tbody>
                {gameState.players.map(p => {
                  const pred = gameState.predictions[p.id];
                  // If prediction not made yet, display a dash or '?'
                  const displayPred = pred !== undefined ? pred : '-';
                  const won = gameState.tricksWon[p.id] || 0;
                  return (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td>{displayPred}</td>
                      <td>{won}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="poker-table">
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

              // Calculate directional vector towards the center to offset the played card
              const centerX = 50;
              const centerY = 50;
              const seatX = parseFloat(pos.left);
              const seatY = parseFloat(pos.top);

              // Vector pointing from seat to center
              const dx = centerX - seatX;
              const dy = centerY - seatY;

              // Normalize the vector
              const dist = Math.sqrt(dx * dx + dy * dy) || 1;
              const nx = dx / dist;
              const ny = dy / dist;

              // Distance to push the played card from the border into the center 
              const cardOffset = 25;
              const playX = nx * cardOffset;
              const playY = ny * cardOffset;

              // Base rotation pointing to center
              const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI) + 90;

              let displayCard = null;
              if (playedCard) {
                // If it's me playing, the seat is exactly at bottom center (+90 deg offset)
                // For a more natural look, we rotate the card so it points center.
                displayCard = (
                  <img
                    src={`/cards/${playedCard.suit}-${playedCard.value}.png`}
                    alt={`${playedCard.value} de ${playedCard.suit}`}
                    className="played-card"
                    style={{
                      '--tx': `${playX}vw`,
                      '--ty': `${playY}vh`,
                      '--rot': `${angleDeg}deg`
                    }}
                  />
                );
              }

              let opponentHand = null;
              if (!isMe && handSize > 0) {
                // Posicionar las cartas del oponente un poquito hacia adentro de su nombre (hacia la mesa)
                opponentHand = (
                  <div style={{ display: 'flex', flexDirection: 'row', position: 'absolute', top: `${ny * 55}px`, left: `calc(50% + ${nx * 55}px)`, transform: 'translate(-50%, -50%)' }}>
                    {Array.from({ length: handSize }).map((_, i) => (
                      <div key={i} className="card-back" style={{ marginLeft: i > 0 ? '-20px' : '0' }}></div>
                    ))}
                  </div>
                );
              }

              return (
                <div key={p.id} className="player-seat" style={{ ...pos, border: isTurn ? '3px solid yellow' : 'none' }}>
                  <strong>{p.name}</strong>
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
