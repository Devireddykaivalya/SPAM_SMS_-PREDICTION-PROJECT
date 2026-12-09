import React from 'react'
import { AlertCircle } from 'lucide-react'

export default function ErrorMessage({ message, onRetry }) {
  if (!message) return null
  return (
    <div className="alert alert-error" role="alert">
      <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, marginBottom: 2 }}>Request Error</div>
        <div>{message}</div>
        {onRetry && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ marginTop: 10 }}
            onClick={onRetry}
          >
            Try Again
          </button>
        )}
      </div>
    </div>
  )
}
