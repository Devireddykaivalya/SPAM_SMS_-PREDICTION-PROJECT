import React from 'react'
import { Loader2 } from 'lucide-react'

export default function LoadingSpinner({ message = 'Loading data...' }) {
  return (
    <div className="spinner-wrap" role="status">
      <Loader2 size={24} className="spin" style={{ color: 'var(--primary-blue)' }} />
      <span style={{ fontSize: 13 }}>{message}</span>
    </div>
  )
}
