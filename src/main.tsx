import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { PendingInvitationsProvider } from './context/PendingInvitationsContext'
import { startBackendWake } from './lib/backendWake'
import './index.css'

// Kick Render free-tier spin-up as soon as the SPA loads (cold start ~1 min).
startBackendWake()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PendingInvitationsProvider>
          <App />
        </PendingInvitationsProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
