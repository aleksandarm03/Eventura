import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './services/authFetch.js'
import './index.css'
import App from './App.jsx'
import { initPerformanceOptimizations } from './utils/performance.js'

// Inicijalizacija performanse optimizacija kada je DOM spreman
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initPerformanceOptimizations();
  });
} else {
  // DOM je već spreman
  initPerformanceOptimizations();
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App/>
  </StrictMode>
)
