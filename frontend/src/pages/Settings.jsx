import React, { useState, useEffect, useCallback } from 'react'
import {
  Server,
  Cpu,
  Database,
  Trash2,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  PanelLeftClose,
} from 'lucide-react'
import {
  getHealth,
  getDatasetInfo,
  clearHistory,
  extractErrorMessage,
} from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorMessage from '../components/ErrorMessage'

export default function Settings({
  sidebarCollapsed,
  onToggleSidebarCollapse,
  onRefreshGlobalHealth,
}) {
  const [health, setHealth] = useState(null)
  const [datasetInfo, setDatasetInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusMsg, setStatusMsg] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [clearing, setClearing] = useState(false)

  const loadSystemState = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [h, d] = await Promise.all([getHealth(), getDatasetInfo()])
      setHealth(h)
      setDatasetInfo(d.dataset)
      if (onRefreshGlobalHealth) {
        onRefreshGlobalHealth()
      }
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [onRefreshGlobalHealth])

  useEffect(() => {
    loadSystemState()
  }, [loadSystemState])

  const handleClearHistory = async () => {
    setClearing(true)
    setError('')
    setStatusMsg('')
    try {
      const res = await clearHistory()
      setConfirmOpen(false)
      setStatusMsg(`Cleared ${res.deleted_count} prediction record(s) from SQLite.`)
      await loadSystemState()
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setClearing(false)
    }
  }

  if (loading) return <LoadingSpinner message="Checking system & backend status..." />

  const model = health?.model || {}
  const db = health?.database || {}

  return (
    <div>
      <div className="page-header-row">
        <div>
          <p className="page-subtitle">
            Live backend connectivity, ML pipeline diagnostics, database status, and workspace controls.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadSystemState}>
          <RefreshCw size={15} />
          Check Connections
        </button>
      </div>

      {error && (
        <div className="mb-20">
          <ErrorMessage message={error} onRetry={loadSystemState} />
        </div>
      )}

      {statusMsg && (
        <div className="alert alert-success mb-20">
          <CheckCircle2 size={18} />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Application & Backend Connection</h2>
              <p className="card-description">Flask REST API health diagnostics</p>
            </div>
            <Server size={18} style={{ color: 'var(--primary-blue)' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Application Name</span>
              <span style={{ fontWeight: 600 }}>{health?.app_name || 'SMS SHIELD'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Project Version</span>
              <span className="mono">{health?.version || '1.0.0'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Backend API Status</span>
              <span className={`badge ${health?.status === 'ok' ? 'badge-ham' : 'badge-spam'}`}>
                {health?.status === 'ok' ? 'Connected' : 'Disconnected'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Last Health Check</span>
              <span>
                {health?.timestamp ? new Date(health.timestamp).toLocaleString() : '—'}
              </span>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Machine Learning Model Status</h2>
              <p className="card-description">Saved Scikit-learn pipeline state</p>
            </div>
            <Cpu size={18} style={{ color: 'var(--primary-blue)' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Model Loading Status</span>
              <span className={`badge ${model.model_loaded ? 'badge-ham' : 'badge-spam'}`}>
                {model.model_loaded ? 'Loaded' : 'Not Loaded'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span className="text-muted">Algorithm</span>
              <span style={{ textAlign: 'right', fontWeight: 500 }}>
                {model.algorithm || 'Multinomial Naive Bayes'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span className="text-muted">Vectorizer</span>
              <span style={{ textAlign: 'right' }}>{model.vectorizer || '—'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Last Trained</span>
              <span>{model.trained_at ? new Date(model.trained_at).toLocaleString() : '—'}</span>
            </div>
          </div>
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Database & Dataset Status</h2>
              <p className="card-description">SQLite storage & active corpus summary</p>
            </div>
            <Database size={18} style={{ color: 'var(--success-green)' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">SQLite Connection</span>
              <span className={`badge ${db.connected ? 'badge-ham' : 'badge-spam'}`}>
                {db.connected ? 'Connected' : 'Error'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Saved Prediction Records</span>
              <span className="mono">{db.total_records ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Active Dataset</span>
              <span style={{ fontWeight: 500 }}>{datasetInfo?.name || 'None loaded'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Dataset Records</span>
              <span className="mono">{datasetInfo?.total_records?.toLocaleString() || '—'}</span>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Workspace & History Management</h2>
              <p className="card-description">Functional interface and SQLite controls</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: 12,
                border: '1px solid var(--border-color)',
                borderRadius: 8,
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>Compact Sidebar Layout</div>
                <div className="text-muted" style={{ fontSize: 12 }}>
                  Collapse desktop navigation sidebar to icon-only mode.
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onToggleSidebarCollapse}
              >
                <PanelLeftClose size={15} />
                {sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: 12,
                border: '1px solid rgba(229, 107, 112, 0.35)',
                backgroundColor: 'var(--spam-red-soft)',
                borderRadius: 8,
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5, color: '#9F2F34' }}>
                  Clear Prediction History
                </div>
                <div style={{ fontSize: 12, color: '#9F2F34' }}>
                  Permanently remove all {db.total_records ?? 0} saved prediction(s) from SQLite.
                </div>
              </div>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={!db.total_records}
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 size={15} />
                Clear History
              </button>
            </div>
          </div>
        </section>
      </div>

      {confirmOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-box">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <AlertTriangle size={22} style={{ color: 'var(--spam-red)' }} />
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Confirm Clear History</h3>
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 18 }}>
              Are you sure you want to delete all {db.total_records ?? 0} prediction record(s) from
              the SQLite database?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmOpen(false)}
                disabled={clearing}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleClearHistory}
                disabled={clearing}
              >
                {clearing ? 'Deleting...' : 'Delete All Records'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
