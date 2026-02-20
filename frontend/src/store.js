import { create } from 'zustand';
import { io } from 'socket.io-client';

const socket = io('http://localhost:3001', { autoConnect: false });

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
