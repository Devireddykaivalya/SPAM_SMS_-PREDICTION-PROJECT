import React from 'react'
import { Menu, ChevronRight } from 'lucide-react'

export default function Header({ title, breadcrumb, health, onOpenMobile }) {
  const backendOnline = health?.status === 'ok'
  const modelReady = health?.model?.model_loaded === true

  let statusLabel = 'Checking Backend...'
  let dotClass = 'warning'

  if (health) {
    if (!backendOnline) {
      statusLabel = 'Backend Offline'
      dotClass = 'offline'
    } else if (modelReady) {
      statusLabel = 'Model Active'
      dotClass = 'online'
    } else {
      statusLabel = 'Model Not Trained'
      dotClass = 'warning'
    }
  }

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        <div className="header-titles">
          <div className="header-breadcrumb">
            <span>SMS SHIELD</span>
            <ChevronRight size={12} />
            <span>{breadcrumb || title}</span>
          </div>
          <h1 className="header-title">{title}</h1>
        </div>
      </div>

      <div className="header-right">
        <div className="status-pill" title="Backend & ML pipeline status">
          <span className={`status-dot ${dotClass}`} />
          <span>{statusLabel}</span>
        </div>
      </div>
    </header>
  )
}
