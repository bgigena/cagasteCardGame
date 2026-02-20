// Lógica principal del juego de cartas

export class GameEngine {
  constructor(players) {
    this.players = players; // Array de { id, name }
    this.scores = {};
    this.predictions = {};
    this.tricksWon = {};
    this.handsSequence = [3, 5, 7, 9];
    this.currentHandIndex = 0;
    this.targetScore = 45;

    this.dealerIndex = 0;
    this.turnIndex = 0;
    this.trickStarterIndex = 0;

    this.deck = [];
    this.hands = {};
    this.tableCards = []; // { playerId, card }
    this.state = 'WAITING'; // WAITING, PREDICTING, PLAYING, TRICK_END, HAND_END, GAME_OVER
    this.winnerId = null;

    this.players.forEach(p => this.scores[p.id] = 0);
  }

  generateDeck() {
    const deck = [];
    for (let m = 0; m < 2; m++) {
      for (let suit of ['oro', 'copa', 'espada', 'basto']) {
        for (let v = 1; v <= 12; v++) {
          deck.push({ value: v, suit, id: `${m}-${suit}-${v}` });
        }
      }
    }
    return deck.sort(() => Math.random() - 0.5);
  }

  startHand() {
    this.deck = this.generateDeck();
    const cardsToDeal = this.handsSequence[this.currentHandIndex];

    this.hands = {};
    this.players.forEach(p => {
      this.hands[p.id] = [];
      for (let i = 0; i < cardsToDeal; i++) {
        this.hands[p.id].push(this.deck.pop());
      }
    });

    this.predictions = {};
    this.tricksWon = {};
    this.players.forEach(p => this.tricksWon[p.id] = 0);
    this.tableCards = [];

    // El turno es del de la "derecha" del dealer
    this.turnIndex = (this.dealerIndex + 1) % this.players.length;
    this.trickStarterIndex = this.turnIndex;

    this.state = 'PREDICTING';
  }

  setPrediction(playerId, amount) {
    if (this.state !== 'PREDICTING') return;
    this.predictions[playerId] = amount;

    if (Object.keys(this.predictions).length === this.players.length) {
      this.state = 'PLAYING';
    }
  }

  playCard(playerId, cardId) {
    if (this.state !== 'PLAYING') return false;
    if (this.players[this.turnIndex].id !== playerId) return false;

    const hand = this.hands[playerId];
    const cardIndex = hand.findIndex(c => c.id === cardId);
    if (cardIndex === -1) return false;

    const [card] = hand.splice(cardIndex, 1);
    this.tableCards.push({ playerId, card });

    this.turnIndex = (this.turnIndex + 1) % this.players.length;

    if (this.tableCards.length === this.players.length) {
      this.evaluateTrick();
    }
    return true;
  }

  evaluateTrick() {
    let winningPlay = this.tableCards[0];
    for (let i = 1; i < this.tableCards.length; i++) {
      if (this.tableCards[i].card.value > winningPlay.card.value) {
        winningPlay = this.tableCards[i];
      }
    }

    const winnerId = winningPlay.playerId;
    this.tricksWon[winnerId]++;
    this.state = 'TRICK_END';
    this.trickWinner = winnerId;

    // Establecer al ganador como el próximo en jugar
    this.turnIndex = this.players.findIndex(p => p.id === winnerId);
    this.trickStarterIndex = this.turnIndex;
  }

  nextTrickOrHand() {
    this.tableCards = [];
    this.trickWinner = null;

    const anyCardsLeft = Object.values(this.hands).some(h => h.length > 0);
    if (anyCardsLeft) {
      this.state = 'PLAYING';
    } else {
      this.calculatePoints();
    }
  }

  calculatePoints() {
    for (const p of this.players) {
      const pred = this.predictions[p.id];
      const won = this.tricksWon[p.id];
      if (pred === won) {
        this.scores[p.id] += pred === 0 ? 2 : (pred + 3);
      }
    }

    const isGameOver = Object.values(this.scores).some(s => s >= this.targetScore);
    if (isGameOver) {
      this.state = 'GAME_OVER';
    } else {
      this.state = 'HAND_END';
      this.currentHandIndex = (this.currentHandIndex + 1) % this.handsSequence.length;
      this.dealerIndex = (this.dealerIndex + 1) % this.players.length;
    }
  }

  getState() {
    return {
      scores: this.scores,
      predictions: this.predictions,
      tricksWon: this.tricksWon,
      currentHandIndex: this.currentHandIndex,
      cardsToDeal: this.handsSequence[this.currentHandIndex],
      dealerIndex: this.dealerIndex,
      turnIndex: this.turnIndex,
      tableCards: this.tableCards,
      state: this.state,
      players: this.players,
      trickWinner: this.trickWinner
    };
  }
}
