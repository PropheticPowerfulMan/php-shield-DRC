/// <reference types="vite/client" />
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { UpdateGate } from './UpdateGate'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <div className="app-frame">
      <App />
      <UpdateGate />
    </div>
  </React.StrictMode>,
)
