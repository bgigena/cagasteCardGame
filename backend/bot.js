// bot.js - Lógica del Bot con Aprendizaje Heurístico (Q-Learning simplificado)
import fs from 'fs';
import path from 'path';

const BRAIN_FILE = path.join(process.cwd(), 'brain.json');

// Default memory for the bots
let brain = {
  // Qué valor de carta se considera "fuerte" para contar como baza ganada segura.
  // Inicialmente es 7, pero si predicen de más, subirá exigiendo cartas mejores (ej: 8 o 10).
  // Si predicen de menos, bajará (ej: con un 6 ya creen que ganan).
  strongThreshold: 7.0,
  handsPlayed: 0
};

// Cargar memoria al iniciar
try {
  if (fs.existsSync(BRAIN_FILE)) {
    const data = fs.readFileSync(BRAIN_FILE, 'utf-8');
    brain = JSON.parse(data);
    console.log(`🤖 Cerebro Bot cargado. strongThreshold actual: ${brain.strongThreshold.toFixed(2)} | Manos jugadas: ${brain.handsPlayed}`);
  }
} catch (e) {
  console.log('No se pudo cargar brain.json, arrancando con cerebro en blanco.');
}

function saveBrain() {
  fs.writeFileSync(BRAIN_FILE, JSON.stringify(brain, null, 2));
}

/**
 * Calcula cuántas bazas el bot predice ganar basado en su memoria.
 */
function botMakePrediction(hand, cardsToDeal, allPredictions, isLast, forbiddenPrediction) {
  // Usar el umbral aprendido (redondeado al entero más cercano)
  const currentThreshold = Math.round(brain.strongThreshold);

  // Contar cartas que superan el umbral para considerarlas "seguras"
  let estimate = hand.filter(c => c.value >= currentThreshold).length;

  // Clamp básico
  estimate = Math.max(0, Math.min(estimate, cardsToDeal));

  if (isLast && estimate === forbiddenPrediction) {
    if (estimate > 0) estimate--;
    else estimate++;
    estimate = Math.max(0, Math.min(estimate, cardsToDeal));
  }

  return estimate;
}

/**
 * Elige la carta a jugar (lógica táctica inmediata, no aprende a largo plazo todavía).
 */
function botChooseCard(hand, tableCards, tricksWon, prediction) {
  const tricksNeeded = prediction - tricksWon;
  const sorted = [...hand].sort((a, b) => a.value - b.value);

  const leadValue = tableCards.length > 0
    ? Math.max(...tableCards.map(tc => tc.card.value))
    : -1;

  if (tricksNeeded > 0) {
    // Intento ganar: juego la menor que supere al líder
    const canWin = sorted.find(c => c.value > leadValue);
    if (canWin) return canWin;
    // Si no puedo ganar, tiro basura (la más baja)
    return sorted[0];
  } else {
    // Ya cumplí o me pasé: tirar la peor carta siempre para intentar perder
    return sorted[0];
  }
}

/**
 * EVALUACIÓN / APRENDIZAJE
 * Se llama al final de cada mano por cada bot que jugó.
 * Ajusta el `strongThreshold` global basado en el error de predicción.
 */
function botLearnFromHand(prediction, tricksWon) {
  const error = tricksWon - prediction; // Positivo = ganó de más. Negativo = ganó de menos.

  // Learning rate diminuto para que requiera muchas manos para converger y no enloquezca.
  const learningRate = 0.05;

  if (error > 0) {
    // Ganó MÁS bazas de las que predijo.
    // Esto significa que su estimación fue muy pesimista. 
    // Tiene que relajar el umbral de lo que considera "carta ganadora".
    brain.strongThreshold -= (error * learningRate);
  } else if (error < 0) {
    // Ganó MENOS bazas de las que predijo.
    // Esto significa que fue muy optimista creyendo que sus cartas bajas ganaban.
    // Tiene que ponerse más exigente.
    brain.strongThreshold += (Math.abs(error) * learningRate);
  }

  // Limitar el umbral para que el bot no se vuelva loco (entre cartas 4 y 12)
  brain.strongThreshold = Math.max(4.0, Math.min(brain.strongThreshold, 12.0));

  brain.handsPlayed++;
  saveBrain();
}

export { botMakePrediction, botChooseCard, botLearnFromHand, brain };
