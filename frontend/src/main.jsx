import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { ScreeningProvider } from './context/ScreeningContext.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ScreeningProvider>
      <App />
    </ScreeningProvider>
  </React.StrictMode>,
);
