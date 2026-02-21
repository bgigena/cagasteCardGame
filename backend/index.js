import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GameEngine } from './game.js';
import { botMakePrediction, botChooseCard } from './bot.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());

// Servir la compilación de producción del frontend de Vite
const frontendDistPath = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendDistPath));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

const rooms = {}; // roomId -> { engine, players: [{id, socketId, name, ready, connected, isBot}] }

// ─── Helpers ──────────────────────────────────────────────────────────────────

function broadcastGameUpdate(roomId) {
  const room = rooms[roomId];
  if (!room?.engine) return;
  io.to(roomId).emit('game_update', room.engine.getState());
  room.players.forEach(p => {
    if (!p.isBot && p.connected) {
      io.to(p.socketId).emit('private_hand', room.engine.hands[p.id]);
    }
  });
}

function scheduleBotTurn(roomId, delayMs = 1200) {
  setTimeout(() => {
    const room = rooms[roomId];
    if (!room?.engine) return;

    const state = room.engine.getState();

    // ── Bots predicting ──────────────────────────────────────────────────────
    if (state.state === 'PREDICTING') {
      const currentPlayer = state.players[state.turnIndex];
      const botPlayer = room.players.find(p => p.id === currentPlayer.id && p.isBot);
      if (!botPlayer) return;

      const hand = room.engine.hands[botPlayer.id];
      const isLast = Object.keys(state.predictions).length === state.players.length - 1;
      const prediction = botMakePrediction(
        hand,
        state.cardsToDeal,
        state.predictions,
        isLast,
        state.forbiddenPrediction
      );

      const result = room.engine.setPrediction(botPlayer.id, prediction);
      if (result?.error) {
        // Fallback: pick any prediction except the forbidden
        const fallback = state.forbiddenPrediction === 0 ? 1 : 0;
        room.engine.setPrediction(botPlayer.id, fallback);
      }

      broadcastGameUpdate(roomId);

      // If still predicting (more bots to go), schedule again
      const newState = room.engine.getState();
      if (newState.state === 'PREDICTING') {
        const nextPlayer = newState.players[newState.turnIndex];
        const nextBot = room.players.find(p => p.id === nextPlayer.id && p.isBot);
        if (nextBot) scheduleBotTurn(roomId);
      } else if (newState.state === 'PLAYING') {
        // ALL predictions done — kick off bot play if first to play is a bot
        const firstPlayer = newState.players[newState.turnIndex];
        const firstBot = room.players.find(p => p.id === firstPlayer.id && p.isBot);
        if (firstBot) scheduleBotTurn(roomId);
      }
    }

    // ── Bots playing ─────────────────────────────────────────────────────────
    else if (state.state === 'PLAYING') {
      const currentPlayer = state.players[state.turnIndex];
      const botPlayer = room.players.find(p => p.id === currentPlayer.id && p.isBot);
      if (!botPlayer) return;

      const hand = room.engine.hands[botPlayer.id];
      const card = botChooseCard(
        hand,
        state.tableCards,
        state.tricksWon[botPlayer.id],
        state.predictions[botPlayer.id]
      );

      const success = room.engine.playCard(botPlayer.id, card.id);
      if (!success) return;

      broadcastGameUpdate(roomId);

      const newState = room.engine.getState();

      if (newState.state === 'TRICK_END') {
        setTimeout(() => {
          room.engine.nextTrickOrHand();
          broadcastGameUpdate(roomId);

          const afterTrick = room.engine.getState();
          if (afterTrick.state === 'HAND_END') {
            setTimeout(() => {
              room.engine.startHand();
              broadcastGameUpdate(roomId);
              // Start prediction phase – may need bots to predict
              const afterHand = room.engine.getState();
              if (afterHand.state === 'PREDICTING') {
                const firstPlayer = afterHand.players[afterHand.turnIndex];
                const firstBot = room.players.find(p => p.id === firstPlayer.id && p.isBot);
                if (firstBot) scheduleBotTurn(roomId);
              }
            }, 3000);
          } else if (afterTrick.state === 'PLAYING') {
            // Next player may be a bot
            const nextPlayer = afterTrick.players[afterTrick.turnIndex];
            const nextBot = room.players.find(p => p.id === nextPlayer.id && p.isBot);
            if (nextBot) scheduleBotTurn(roomId);
          }
        }, 2000);
      } else if (newState.state === 'PLAYING') {
        const nextPlayer = newState.players[newState.turnIndex];
        const nextBot = room.players.find(p => p.id === nextPlayer.id && p.isBot);
        if (nextBot) scheduleBotTurn(roomId);
      }
    }
  }, delayMs);
}

// ─── Socket Handlers ───────────────────────────────────────────────────────────

io.on('connection', (socket) => {
  console.log('Conectado:', socket.id);

  socket.on('join_room', ({ roomId, playerName }) => {
    socket.join(roomId);
    if (!rooms[roomId]) rooms[roomId] = { engine: null, players: [] };
    const room = rooms[roomId];

    // Reconnect by name
    const existing = room.players.find(p => p.name === playerName && !p.isBot);
    if (existing) {
      if (!existing.connected) {
        existing.socketId = socket.id;
        existing.connected = true;
        io.to(roomId).emit('room_update', room.players);
        if (room.engine) {
          socket.emit('game_update', room.engine.getState());
          socket.emit('private_hand', room.engine.hands[existing.id]);
        }
        return;
      } else {
        socket.emit('error', 'El nombre ya está en uso en esta sala');
        return;
      }
    }

    if (room.engine) { socket.emit('error', 'El juego ya ha comenzado'); return; }
    if (room.players.filter(p => !p.isBot).length >= 10) { socket.emit('error', 'La sala está llena'); return; }

    room.players.push({ id: playerName, socketId: socket.id, name: playerName, ready: false, connected: true, isBot: false });
    io.to(roomId).emit('room_update', room.players);
  });

  // ── Crear sala con bots ────────────────────────────────────────────────────
  socket.on('start_solo', ({ roomId, playerName, botCount }) => {
    socket.join(roomId);
    if (rooms[roomId]) { socket.emit('error', 'La sala ya existe'); return; }
    rooms[roomId] = { engine: null, players: [] };
    const room = rooms[roomId];

    // Add human player
    room.players.push({ id: playerName, socketId: socket.id, name: playerName, ready: true, connected: true, isBot: false });

    // Add bots
    const botNames = ['Bot Azul 🤖', 'Bot Rojo 🔴', 'Bot Verde 🟢', 'Bot Naranja 🟠', 'Bot Purpura 🟣', 'Bot Amarillo 🟡', 'Bot Celeste 🔵', 'Bot Rosa 🌸', 'Bot Blanco ⚪'];
    for (let i = 0; i < Math.min(botCount, 9); i++) {
      const botName = botNames[i];
      room.players.push({ id: botName, socketId: null, name: botName, ready: true, connected: true, isBot: true });
    }

    // Start game immediately
    room.engine = new GameEngine(room.players.map(p => ({ id: p.id, name: p.name })));
    room.engine.startHand();

    io.to(roomId).emit('room_update', room.players);
    io.to(roomId).emit('game_update', room.engine.getState());
    socket.emit('private_hand', room.engine.hands[playerName]);

    // Kick off bot turns if a bot goes first
    const state = room.engine.getState();
    if (state.state === 'PREDICTING') {
      const firstPlayer = state.players[state.turnIndex];
      const firstBot = room.players.find(p => p.id === firstPlayer.id && p.isBot);
      if (firstBot) scheduleBotTurn(roomId);
    }
  });

  socket.on('set_ready', (roomId) => {
    const room = rooms[roomId];
    if (!room) return;
    const player = room.players.find(p => p.socketId === socket.id);
    if (player) player.ready = true;
    io.to(roomId).emit('room_update', room.players);

    const allReady = room.players.every(p => p.ready);
    if (allReady && room.players.length >= 2) {
      room.engine = new GameEngine(room.players.map(p => ({ id: p.id, name: p.name })));
      room.engine.startHand();
      io.to(roomId).emit('game_update', room.engine.getState());
      room.players.forEach(p => {
        if (!p.isBot) io.to(p.socketId).emit('private_hand', room.engine.hands[p.id]);
      });

      // Bots may need to go first
      const state = room.engine.getState();
      if (state.state === 'PREDICTING') {
        const firstPlayer = state.players[state.turnIndex];
        const firstBot = room.players.find(p => p.id === firstPlayer.id && p.isBot);
        if (firstBot) scheduleBotTurn(roomId);
      }
    }
  });

  socket.on('make_prediction', ({ roomId, prediction }) => {
    const room = rooms[roomId];
    if (!room?.engine) return;
    const player = room.players.find(p => p.socketId === socket.id);
    if (!player) return;

    const result = room.engine.setPrediction(player.id, parseInt(prediction, 10));
    if (result?.error) { socket.emit('error', result.error); return; }
    socket.emit('error', null);
    broadcastGameUpdate(roomId);

    // If it's now a bot's turn to predict or play, trigger
    const state = room.engine.getState();
    if (state.state === 'PREDICTING') {
      const nextPlayer = state.players[state.turnIndex];
      const nextBot = room.players.find(p => p.id === nextPlayer.id && p.isBot);
      if (nextBot) scheduleBotTurn(roomId);
    } else if (state.state === 'PLAYING') {
      // Human was the last to predict — kick off bot play if first to play is a bot
      const firstPlayer = state.players[state.turnIndex];
      const firstBot = room.players.find(p => p.id === firstPlayer.id && p.isBot);
      if (firstBot) scheduleBotTurn(roomId);
    }
  });

  socket.on('play_card', ({ roomId, cardId }) => {
    const room = rooms[roomId];
    if (!room?.engine) return;
    const player = room.players.find(p => p.socketId === socket.id);
    if (!player) return;

    const success = room.engine.playCard(player.id, cardId);
    if (!success) return;

    broadcastGameUpdate(roomId);

    const state = room.engine.getState();
    if (state.state === 'TRICK_END') {
      setTimeout(() => {
        room.engine.nextTrickOrHand();
        broadcastGameUpdate(roomId);

        const afterTrick = room.engine.getState();
        if (afterTrick.state === 'HAND_END') {
          setTimeout(() => {
            room.engine.startHand();
            broadcastGameUpdate(roomId);
            // Kick off bots again for new hand prediction
            const afterHand = room.engine.getState();
            if (afterHand.state === 'PREDICTING') {
              const firstPlayer = afterHand.players[afterHand.turnIndex];
              const firstBot = room.players.find(p => p.id === firstPlayer.id && p.isBot);
              if (firstBot) scheduleBotTurn(roomId);
            }
          }, 3000);
        } else if (afterTrick.state === 'PLAYING') {
          const nextPlayer = afterTrick.players[afterTrick.turnIndex];
          const nextBot = room.players.find(p => p.id === nextPlayer.id && p.isBot);
          if (nextBot) scheduleBotTurn(roomId);
        }
      }, 2000);
    } else if (state.state === 'PLAYING') {
      const nextPlayer = state.players[state.turnIndex];
      const nextBot = room.players.find(p => p.id === nextPlayer.id && p.isBot);
      if (nextBot) scheduleBotTurn(roomId);
    }
  });

  socket.on('disconnect', () => {
    for (const roomId in rooms) {
      const room = rooms[roomId];
      const player = room.players.find(p => p.socketId === socket.id);
      if (player) {
        player.connected = false;
        io.to(roomId).emit('room_update', room.players);
        const anyConnected = room.players.some(p => p.connected && !p.isBot);
        if (!anyConnected) {
          console.log(`Eliminando sala vacía: ${roomId}`);
          delete rooms[roomId];
        }
        break;
      }
    }
  });
});

// Catch-all para SPA: cualquier otra ruta devuelve el index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendDistPath, 'index.html'));
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => { console.log(`Servidor en puerto ${PORT}`); });
