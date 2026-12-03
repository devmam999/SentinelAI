import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { PendingInvitationsProvider } from './context/PendingInvitationsContext'
import { startBackendWake } from './lib/backendWake'
import './index.css'

// Nudge Render free-tier spin-up on first page load (Schedule keeps it warm ongoing).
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
