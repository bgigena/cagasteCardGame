import { create } from 'zustand';
import { io } from 'socket.io-client';

// Si estamos en producción (servido por el backend Express), conectarse al mismo host ("/")
// Si estamos desarrollando (Vite en el 5173), tirar la red al puerto 3001 local.
const socketUrl = import.meta.env.PROD ? '/' : 'http://localhost:3001';
const socket = io(socketUrl, { autoConnect: false });

export const useGameStore = create((set, get) => ({
  socket,
  gameState: null, // Estado del GameEngine
  players: [], // Jugadores en la sala
  privateHand: [], // Mis cartas
  roomId: '',
  playerName: '',
  joined: false,
  error: null,

  startSolo: (roomId, playerName, botCount) => {
    socket.connect();
    set({ roomId, playerName, joined: true });
    socket.emit('start_solo', { roomId, playerName, botCount });
  },

  connect: (roomId, playerName) => {
    socket.connect();
    set({ roomId, playerName });
    socket.emit('join_room', { roomId, playerName });
  },

  restart: () => {
    socket.disconnect();
    set({ joined: false, gameState: null, players: [], privateHand: [], roomId: '', playerName: '', error: null });
  },

  setReady: () => {
    socket.emit('set_ready', get().roomId);
  },

  makePrediction: (amount) => {
    socket.emit('make_prediction', { roomId: get().roomId, prediction: amount });
  },

  playCard: (cardId) => {
    socket.emit('play_card', { roomId: get().roomId, cardId });
  }
}));

socket.on('room_update', (players) => {
  useGameStore.setState({ players, joined: true, error: null });
});

socket.on('game_update', (gameState) => {
  useGameStore.setState({ gameState });
});

socket.on('private_hand', (privateHand) => {
  useGameStore.setState({ privateHand });
});

socket.on('error', (msg) => {
  useGameStore.setState({ error: msg });
});
