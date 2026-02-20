const colors = {
  oro: '#ffd700', // Gold
  copa: '#ff4c4c', // Red
  espada: '#4c8cff', // Blue
  basto: '#4caf50' // Green
};

const symbols = {
  oro: '🪙',
  copa: '🍷',
  espada: '🗡️',
  basto: '🌿'
};

const generateCardCSS = () => {
  let css = `
.card {
  width: 80px;
  height: 120px;
  background: white;
  color: black;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 5px;
  font-weight: bold;
  font-size: 20px;
  border: 2px solid #ccc;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  box-shadow: 0 4px 8px rgba(0,0,0,0.3);
  margin: 0 5px;
  user-select: none;
  background-image: radial-gradient(circle at center, #ffffff 0%, #f0f0f0 100%);
}

.card:hover {
  transform: translateY(-20px);
  box-shadow: 0 10px 20px rgba(0,0,0,0.5);
}

.card-top {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
}

.card-center {
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 36px;
  flex: 1;
}

.card-bottom {
  display: flex;
  justify-content: flex-end;
  align-items: flex-end;
  transform: rotate(180deg);
}

.suit-oro { color: ${colors.oro}; text-shadow: 1px 1px 0px #000; }
.suit-copa { color: ${colors.copa}; }
.suit-espada { color: ${colors.espada}; }
.suit-basto { color: ${colors.basto}; }

/* Bordes específicos del palo (la 'pinta' española) */
.pinta-oro { border-top: 4px solid white; } /* Sin cortes */
.pinta-copa { border-top: 4px dashed ${colors.copa}; } /* 1 corte */
.pinta-espada { border-top: 4px dotted ${colors.espada}; } /* 2 cortes */
.pinta-basto { border-top: 4px double ${colors.basto}; } /* 3 cortes */
  `;

  return css;
};

export default generateCardCSS;
