import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  Download,
  Trash2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  History as HistoryIcon,
} from 'lucide-react'
import {
  getHistory,
  exportHistoryCSV,
  clearHistory,
  extractErrorMessage,
} from '../services/api'
import PredictionBadge from '../components/PredictionBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'

export default function PredictionHistory({ onHistoryCleared }) {
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState('')
  const [label, setLabel] = useState('ALL')
  const [sort, setSort] = useState('newest')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [clearing, setClearing] = useState(false)

  const fetchHistory = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getHistory({
        search,
        label,
        sort,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        page,
        per_page: 12,
      })
      setItems(data.items || [])
      setTotal(data.total || 0)
      setTotalPages(data.total_pages || 1)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [search, label, sort, dateFrom, dateTo, page])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  const handleExport = async () => {
    setExporting(true)
    setError('')
    try {
      const blob = await exportHistoryCSV({
        search,
        label,
        sort,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      })
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'text/csv' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'sms_shield_prediction_history.csv')
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  const handleClearConfirmed = async () => {
    setClearing(true)
    setError('')
    try {
      await clearHistory()
      setConfirmOpen(false)
      setPage(1)
      await fetchHistory()
      if (onHistoryCleared) {
        onHistoryCleared()
      }
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setClearing(false)
    }
  }

  return (
    <div>
      <div className="page-header-row">
        <div>
          <p className="page-subtitle">
            Browse, search, filter, and export all SMS predictions persisted in the SQLite database.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExport}
            disabled={exporting || total === 0}
          >
            <Download size={15} />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setConfirmOpen(true)}
            disabled={total === 0}
          >
            <Trash2 size={15} />
            Clear History
          </button>
        </div>
      </div>

      <section className="card mb-20">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 12,
          }}
        >
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-secondary)',
              }}
            />
            <input
              type="text"
              className="input"
              style={{ paddingLeft: 34 }}
              placeholder="Search SMS text..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>

          <select
            className="select"
            value={label}
            onChange={(e) => {
              setLabel(e.target.value)
              setPage(1)
            }}
            aria-label="Filter by prediction label"
          >
            <option value="ALL">All Labels</option>
            <option value="SPAM">SPAM Only</option>
            <option value="HAM">HAM Only</option>
          </select>

          <select
            className="select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value)
              setPage(1)
            }}
            aria-label="Sort order"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>

          <input
            type="date"
            className="input"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value)
              setPage(1)
            }}
            aria-label="Filter from date"
            title="From Date"
          />

          <input
            type="date"
            className="input"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value)
              setPage(1)
            }}
            aria-label="Filter to date"
            title="To Date"
          />
        </div>
      </section>

      {error && <ErrorMessage message={error} onRetry={fetchHistory} />}

      <section className="card">
        {loading ? (
          <LoadingSpinner message="Loading prediction history..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon={HistoryIcon}
            title="No Prediction Records Found"
            description="No saved predictions match your current filters, or no SMS messages have been analyzed yet."
            action={
              <Link to="/detect" className="btn btn-primary btn-sm">
                Analyze an SMS
              </Link>
            }
          />
        ) : (
          <>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>SMS Message</th>
                    <th>Predicted Result</th>
                    <th>Spam Prob.</th>
                    <th>Ham Prob.</th>
                    <th>Confidence</th>
                    <th>Date & Time</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => (
                    <tr key={row.id}>
                      <td className="mono">#{row.id}</td>
                      <td style={{ maxWidth: 380, wordBreak: 'break-word' }}>{row.message}</td>
                      <td>
                        <PredictionBadge label={row.predicted_label} />
                      </td>
                      <td className="mono">{(row.spam_probability * 100).toFixed(2)}%</td>
                      <td className="mono">{(row.ham_probability * 100).toFixed(2)}%</td>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {(row.confidence * 100).toFixed(2)}%
                      </td>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontSize: 12.5 }}>
                        {new Date(row.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <div className="text-muted" style={{ fontSize: 13 }}>
                Showing page {page} of {totalPages} ({total.toLocaleString()} total record{total === 1 ? '' : 's'})
              </div>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={15} />
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {confirmOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-box">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <AlertTriangle size={22} style={{ color: 'var(--spam-red)' }} />
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Clear Prediction History?</h3>
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 18 }}>
              This will permanently delete all {total} saved prediction record(s) from the SQLite
              database. This action cannot be undone.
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
                onClick={handleClearConfirmed}
                disabled={clearing}
              >
                {clearing ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
