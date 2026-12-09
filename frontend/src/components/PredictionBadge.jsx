import React from 'react'
import { ShieldAlert, ShieldCheck } from 'lucide-react'

export default function PredictionBadge({ label }) {
  const isSpam = String(label || '').toUpperCase() === 'SPAM'
  return (
    <span className={`badge ${isSpam ? 'badge-spam' : 'badge-ham'}`}>
      {isSpam ? <ShieldAlert size={13} /> : <ShieldCheck size={13} />}
      {isSpam ? 'SPAM' : 'HAM'}
    </span>
  )
}
