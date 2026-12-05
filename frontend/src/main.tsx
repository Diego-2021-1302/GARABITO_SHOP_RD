import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Polyfill for Array.at (CRITICAL for compatibility)
if (!Array.prototype.at) {
  Array.prototype.at = function(n) {
    n = Math.trunc(n) || 0;
    if (n < 0) n += this.length;
    if (n < 0 || n >= this.length) return undefined;
    return this[n];
  };
}

import { HelmetProvider } from 'react-helmet-async'
import { registerSW } from 'virtual:pwa-register'
import './utils/pwaInstall'
import './index.css'
import App from './App'
import { initializeApiConfig } from './config/apiConfig'

// Register Service Worker for PWA
registerSW({ immediate: true })

void initializeApiConfig().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <HelmetProvider>
        <App />
      </HelmetProvider>
    </StrictMode>,
  )
})
