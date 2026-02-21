const generateCardCSS = () => {
  return `
.card {
  width: 80px;
  height: 124px;
  border-radius: 6px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  box-shadow: 0 4px 8px rgba(0,0,0,0.4);
  margin: 0 -8px;
  user-select: none;
  background-size: cover;
  background-position: center;
  background-color: white;
  display: inline-block;
}

.my-hand-container .card:hover {
  transform: translateY(-24px);
  box-shadow: 0 12px 24px rgba(0,0,0,0.7);
  z-index: 10;
  position: relative;
}

.card-back {
  width: 54px;
  height: 80px;
  border-radius: 4px;
  border: 3px solid white;
  background-color: #003d99;
  background-image: repeating-linear-gradient(
    45deg,
    transparent, transparent 4px,
    rgba(255,255,255,0.15) 4px, rgba(255,255,255,0.15) 8px
  );
  box-shadow: 0 2px 6px rgba(0,0,0,0.6);
  display: inline-block;
  margin: 0 -20px;
}
  `;
};

export default generateCardCSS;
