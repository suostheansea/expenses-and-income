import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './styles/index.css';

// Register Service Worker so the app works 100% offline once opened once
registerSW({
  immediate: true,
  onOfflineReady() {
    window.__PWA_OFFLINE_READY__ = true;
    window.dispatchEvent(new CustomEvent('pwa-offline-ready'));
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
