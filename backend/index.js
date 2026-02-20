import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { GameEngine } from './game.js';

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const rooms = {}; // roomId -> { engine: GameEngine, players: [{id, socketId, name, ready, connected}] }

io.on('connection', (socket) => {
  console.log('Usuario conectado:', socket.id);

  socket.on('join_room', ({ roomId, playerName }) => {
    socket.join(roomId);
    if (!rooms[roomId]) {
      rooms[roomId] = { engine: null, players: [] };
    }

    const room = rooms[roomId];

    // Reconexión por Nombre
    const existingPlayer = room.players.find(p => p.name === playerName);
    if (existingPlayer) {
      if (!existingPlayer.connected) {
        existingPlayer.socketId = socket.id;
        existingPlayer.connected = true;
        io.to(roomId).emit('room_update', room.players);

        if (room.engine) {
          socket.emit('game_update', room.engine.getState());
          socket.emit('private_hand', room.engine.hands[existingPlayer.id]);
        }
        return;
      } else {
        socket.emit('error', 'El nombre ya está en uso en esta sala');
        return;
      }
    }

    if (room.engine) {
      socket.emit('error', 'El juego ya ha comenzado');
      return;
    }

    if (room.players.length >= 10) {
      socket.emit('error', 'La sala está llena');
      return;
    }

    // Usaremos el Nombre como ID para el GameEngine y mantendremos socketId actualizado
    room.players.push({ id: playerName, socketId: socket.id, name: playerName, ready: false, connected: true });
    io.to(roomId).emit('room_update', room.players);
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
        io.to(p.socketId).emit('private_hand', room.engine.hands[p.id]);
      });
    }
  });

  socket.on('make_prediction', ({ roomId, prediction }) => {
    const room = rooms[roomId];
    if (!room || !room.engine) return;

    const player = room.players.find(p => p.socketId === socket.id);
    if (!player) return;

    room.engine.setPrediction(player.id, prediction);
    io.to(roomId).emit('game_update', room.engine.getState());
  });

  socket.on('play_card', ({ roomId, cardId }) => {
    const room = rooms[roomId];
    if (!room || !room.engine) return;

    const player = room.players.find(p => p.socketId === socket.id);
    if (!player) return;

    const success = room.engine.playCard(player.id, cardId);
    if (success) {
      io.to(roomId).emit('game_update', room.engine.getState());
      io.to(socket.id).emit('private_hand', room.engine.hands[player.id]);

      if (room.engine.state === 'TRICK_END') {
        setTimeout(() => {
          room.engine.nextTrickOrHand();
          io.to(roomId).emit('game_update', room.engine.getState());
          if (room.engine.state === 'HAND_END') {
            setTimeout(() => {
              room.engine.startHand();
              io.to(roomId).emit('game_update', room.engine.getState());
              room.players.forEach(p => {
                if (p.connected) {
                  io.to(p.socketId).emit('private_hand', room.engine.hands[p.id]);
                }
              });
            }, 3000);
          }
        }, 2000);
      }
    }
  });

  socket.on('disconnect', () => {
    console.log('Usuario desconectado:', socket.id);
    for (const roomId in rooms) {
      const room = rooms[roomId];
      const player = room.players.find(p => p.socketId === socket.id);
      if (player) {
        player.connected = false;
        io.to(roomId).emit('room_update', room.players);

        const anyConnected = room.players.some(p => p.connected);
        if (!anyConnected) {
          console.log(`Eliminando sala vacía y abandonada: ${roomId}`);
          delete rooms[roomId];
        }
        break;
      }
    }
  });
});

const PORT = 3001;
httpServer.listen(PORT, () => {
  console.log(`Servidor escuchando en puerto ${PORT}`);
});
