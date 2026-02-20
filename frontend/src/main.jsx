import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

import generateCardCSS from './cardStyles.js';
const styleSheet = document.createElement("style");
styleSheet.innerText = generateCardCSS();
document.head.appendChild(styleSheet);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
