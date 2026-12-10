import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { StoreProvider } from './context/StoreContext.jsx';
import { ToastProvider } from './components/ui/Toast.jsx';
import './index.css';

// HashRouter keeps deep links working on any static host without server rewrites.
// Swap for BrowserRouter once a real server/CDN rewrite rule is in place.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <ToastProvider>
        <StoreProvider>
          <App />
        </StoreProvider>
      </ToastProvider>
    </HashRouter>
  </React.StrictMode>
);
