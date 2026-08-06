import React from 'react'
import ReactDOM from 'react-dom/client'
import PopoverApp from './PopoverApp'
import './styles/theme.css'
import './styles/popover.css'

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <PopoverApp />
  </React.StrictMode>
)
