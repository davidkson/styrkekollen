import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { DEFAULT_THEME } from './hooks/useTheme'

// Apply saved theme before first render to avoid flash
const saved = localStorage.getItem("theme") ?? DEFAULT_THEME;
document.documentElement.setAttribute("data-theme", saved);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
