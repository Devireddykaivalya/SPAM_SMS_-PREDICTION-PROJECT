import React, { useEffect, useState, useCallback } from 'react'
import {
  Database,
  Upload,
  Search,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts'
import {
  getDatasetInfo,
  getDatasetPreview,
  uploadDatasetCSV,
  trainModel,
  extractErrorMessage,
} from '../services/api'
import PredictionBadge from '../components/PredictionBadge'
import StatCard from '../components/StatCard'
import ChartCard from '../components/ChartCard'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'

export default function DatasetExplorer({ onModelUpdated }) {
  const [info, setInfo] = useState(null)
  const [staged, setStaged] = useState(null)
  const [preview, setPreview] = useState([])
  const [previewTotal, setPreviewTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState('')
  const [labelFilter, setLabelFilter] = useState('ALL')

  const [loading, setLoading] = useState(true)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [error, setError] = useState('')
  const [uploadStatus, setUploadStatus] = useState('')
  const [uploading, setUploading] = useState(false)
  const [training, setTraining] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)

  const loadInfo = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getDatasetInfo()
      setInfo(data.dataset)
      setStaged(data.staged_dataset)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  const loadPreview = useCallback(async () => {
    setPreviewLoading(true)
    try {
      const data = await getDatasetPreview({
        search,
        label: labelFilter,
        page,
        per_page: 15,
      })
      setPreview(data.items || [])
      setPreviewTotal(data.total || 0)
      setTotalPages(data.total_pages || 1)
    } catch {
      setPreview([])
      setPreviewTotal(0)
    } finally {
      setPreviewLoading(false)
    }
  }, [search, labelFilter, page])

  useEffect(() => {
    loadInfo()
  }, [loadInfo])

  useEffect(() => {
    if (info) {
      loadPreview()
    }
  }, [info, loadPreview])

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!selectedFile) {
      setError('Please choose a .csv file to upload.')
      return
    }
    setUploading(true)
    setError('')
    setUploadStatus('')
    try {
      const res = await uploadDatasetCSV(selectedFile)
      setStaged(res.staged_dataset)
      setUploadStatus(res.message)
      setSelectedFile(null)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setUploading(false)
    }
  }

  const handleConfirmTrain = async (source = 'staged') => {
    setTraining(true)
    setError('')
    setUploadStatus('')
    try {
      const res = await trainModel(source)
      setUploadStatus(
        `${res.message} New accuracy: ${(res.metadata.metrics.accuracy * 100).toFixed(2)}%`
      )
      setStaged(null)
      await loadInfo()
      setPage(1)
      if (onModelUpdated) {
        onModelUpdated()
      }
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setTraining(false)
    }
  }

  if (loading) return <LoadingSpinner message="Loading dataset information..." />

  const distData = info
    ? [
        { name: 'HAM (Legitimate)', count: info.ham_records || 0, color: '#35A77E' },
        { name: 'SPAM', count: info.spam_records || 0, color: '#E56B70' },
      ]
    : []

  return (
    <div>
      <div className="page-header-row">
        <div>
          <p className="page-subtitle">
            Inspect the training SMS dataset, explore real records, or safely upload a custom CSV dataset.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-20">
          <ErrorMessage message={error} />
        </div>
      )}

      {uploadStatus && (
        <div className="alert alert-success mb-20">
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>{uploadStatus}</div>
        </div>
      )}

      {staged && (
        <div className="alert alert-warning mb-20" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 12, flex: 1 }}>
            <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Staged Dataset Ready for Confirmation:</strong> {staged.filename} —{' '}
              {staged.total_records} valid records ({staged.spam_records} spam,{' '}
              {staged.ham_records} ham, {staged.duplicates_removed} duplicates removed).
              <div style={{ fontSize: 12.5, marginTop: 3 }}>
                Your currently active model has not been overwritten yet. Confirm below to train a new
                Naive Bayes model and replace the active dataset.
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-success"
            onClick={() => handleConfirmTrain('staged')}
            disabled={training}
          >
            {training ? (
              <>
                <Loader2 size={15} className="spin" />
                Training...
              </>
            ) : (
              'Confirm & Train Model'
            )}
          </button>
        </div>
      )}

      {info ? (
        <>
          <div className="stats-grid">
            <StatCard
              title="Total Unique Records"
              value={(info.total_records || 0).toLocaleString()}
              description={`${info.duplicates_removed ?? 0} duplicates removed`}
              icon={Database}
              tone="blue"
            />
            <StatCard
              title="Spam Records"
              value={(info.spam_records || 0).toLocaleString()}
              description={`${
                info.total_records
                  ? ((info.spam_records / info.total_records) * 100).toFixed(1)
                  : 0
              }% of dataset`}
              icon={AlertTriangle}
              tone="red"
            />
            <StatCard
              title="Ham Records"
              value={(info.ham_records || 0).toLocaleString()}
              description={`${
                info.total_records
                  ? ((info.ham_records / info.total_records) * 100).toFixed(1)
                  : 0
              }% of dataset`}
              icon={CheckCircle2}
              tone="green"
            />
            <StatCard
              title="Dataset Source"
              value={info.source === 'UCI Machine Learning Repository' ? 'UCI Repo' : 'CSV'}
              description={info.name}
              icon={Database}
              tone="blue"
            />
          </div>

          <div className="grid-2">
            <ChartCard
              title="Dataset Class Distribution"
              description="Label balance in the active training dataset"
            >
              <div style={{ width: '100%', height: 230 }}>
                <ResponsiveContainer>
                  <BarChart data={distData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9ED" />
                    <XAxis dataKey="name" tick={{ fill: '#263344', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#8792A0', fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={72}>
                      {distData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Dataset Provenance & Preprocessing</h2>
                  <p className="card-description">Source metadata and cleaning rules applied</p>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span className="text-muted">Dataset Name</span>
                  <span style={{ fontWeight: 600 }}>{info.name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span className="text-muted">Source</span>
                  <span>{info.source}</span>
                </div>
                {info.source_url && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <span className="text-muted">Official URL</span>
                    <a
                      href={info.source_url}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: 'var(--primary-blue)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      UCI Repository <ExternalLink size={13} />
                    </a>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span className="text-muted">Retrieved / Loaded</span>
                  <span>
                    {info.retrieval_date ? new Date(info.retrieval_date).toLocaleDateString() : '—'}
                  </span>
                </div>
                <div
                  style={{
                    marginTop: 8,
                    padding: 12,
                    borderRadius: 8,
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-color)',
                    fontSize: 12.5,
                  }}
                >
                  <strong>Text Preprocessing Pipeline:</strong> Converts SMS text to lowercase,
                  normalizes whitespace, removes empty/invalid rows and exact duplicates, while
                  intentionally preserving currency symbols (£, $), numbers, and URLs because they
                  are strong spam indicators.
                </div>
              </div>
            </section>
          </div>
        </>
      ) : (
        <div className="card mb-20">
          <EmptyState
            icon={Database}
            title="No Dataset Loaded Yet"
            description="Upload a labeled CSV file below (e.g., columns v1/v2 or label/message) or run train_model.py to download the UCI SMS Spam Collection."
          />
        </div>
      )}

      <section className="card mb-20">
        <div className="card-header">
          <div>
            <h2 className="card-title">Upload Custom CSV Dataset (Safe Staging)</h2>
            <p className="card-description">
              Supports column pairs like <code>v1/v2</code>, <code>label/message</code>,{' '}
              <code>category/text</code>, or <code>class/sms</code>. Existing model remains safe until you confirm training.
            </p>
          </div>
        </div>
        <form
          onSubmit={handleUpload}
          style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}
        >
          <input
            type="file"
            accept=".csv"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            className="input"
            style={{ maxWidth: 360 }}
          />
          <button type="submit" className="btn btn-primary" disabled={uploading}>
            {uploading ? (
              <>
                <Loader2 size={15} className="spin" />
                Validating CSV...
              </>
            ) : (
              <>
                <Upload size={15} />
                Upload & Validate CSV
              </>
            )}
          </button>
        </form>
      </section>

      {info && (
        <section className="card">
          <div className="card-header" style={{ flexWrap: 'wrap' }}>
            <div>
              <h2 className="card-title">Sample Dataset Preview</h2>
              <p className="card-description">
                Live records from {info.filename || 'active dataset'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-secondary)',
                  }}
                />
                <input
                  type="text"
                  className="input"
                  style={{ paddingLeft: 32, width: 220 }}
                  placeholder="Search dataset..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                />
              </div>
              <select
                className="select"
                style={{ width: 140 }}
                value={labelFilter}
                onChange={(e) => {
                  setLabelFilter(e.target.value)
                  setPage(1)
                }}
              >
                <option value="ALL">All Labels</option>
                <option value="SPAM">SPAM</option>
                <option value="HAM">HAM</option>
              </select>
            </div>
          </div>

          {previewLoading ? (
            <LoadingSpinner message="Loading dataset records..." />
          ) : preview.length === 0 ? (
            <EmptyState
              title="No Matching Dataset Records"
              description="Try clearing your search query or switching the label filter."
            />
          ) : (
            <>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Row #</th>
                      <th>Label</th>
                      <th>SMS Message</th>
                      <th>Chars</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((row) => (
                      <tr key={row.row_id}>
                        <td className="mono">{row.row_id}</td>
                        <td>
                          <PredictionBadge label={row.label} />
                        </td>
                        <td style={{ wordBreak: 'break-word' }}>{row.message}</td>
                        <td className="mono">{row.length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pagination">
                <div className="text-muted" style={{ fontSize: 13 }}>
                  Page {page} of {totalPages} ({previewTotal.toLocaleString()} matching records)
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
      )}
    </div>
  )
}
