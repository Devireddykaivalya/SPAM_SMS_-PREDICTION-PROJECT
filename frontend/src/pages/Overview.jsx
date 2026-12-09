import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ShieldAlert,
  ShieldCheck,
  Target,
  ArrowRight,
  Database,
  Cpu,
  MessageSquarePlus,
  RefreshCw,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  Cell,
} from 'recharts'
import { getStats, extractErrorMessage } from '../services/api'
import StatCard from '../components/StatCard'
import ChartCard from '../components/ChartCard'
import PredictionBadge from '../components/PredictionBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'

function formatLocalTime(isoStr) {
  if (!isoStr) return '—'
  const date = new Date(isoStr)
  return Number.isNaN(date.getTime()) ? isoStr : date.toLocaleString()
}

export default function Overview() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchStats = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getStats()
      setStats(data)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  if (loading) return <LoadingSpinner message="Loading dashboard overview..." />
  if (error) return <ErrorMessage message={error} onRetry={fetchStats} />

  const totalAnalyzed = stats?.total_sms_analyzed ?? 0
  const totalSpam = stats?.total_spam ?? 0
  const totalHam = stats?.total_ham ?? 0
  const modelAcc =
    stats?.model_accuracy !== null && stats?.model_accuracy !== undefined
      ? `${(stats.model_accuracy * 100).toFixed(2)}%`
      : 'Not Trained'

  const distributionData = [
    { name: 'SPAM', count: totalSpam, color: '#E56B70' },
    { name: 'HAM', count: totalHam, color: '#35A77E' },
  ]

  const activityData = stats?.activity_over_time || []
  const recentPredictions = stats?.recent_predictions || []
  const datasetInfo = stats?.dataset_information
  const modelReady = stats?.model_status?.model_loaded

  return (
    <div>
      <div className="page-header-row">
        <div>
          <p className="page-subtitle">
            Real-time SMS classification overview backed by SQLite history and Multinomial Naive Bayes.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={fetchStats}>
            <RefreshCw size={15} />
            Refresh
          </button>
          <Link to="/detect" className="btn btn-primary">
            <MessageSquarePlus size={16} />
            Analyze New SMS
          </Link>
        </div>
      </div>

      {!modelReady && (
        <div className="alert alert-warning mb-20">
          <Cpu size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Trained ML Model Not Found:</strong> Prediction is currently unavailable.
            Run <code>python train_model.py</code> in the backend folder or upload a CSV dataset in{' '}
            <Link to="/dataset" style={{ textDecoration: 'underline', fontWeight: 600 }}>
              Dataset Explorer
            </Link>
            .
          </div>
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          title="Total SMS Analyzed"
          value={totalAnalyzed.toLocaleString()}
          description="Saved predictions in SQLite"
          icon={Activity}
          tone="blue"
        />
        <StatCard
          title="Total Spam Messages"
          value={totalSpam.toLocaleString()}
          description="Flagged as suspicious / spam"
          icon={ShieldAlert}
          tone="red"
        />
        <StatCard
          title="Total Ham Messages"
          value={totalHam.toLocaleString()}
          description="Classified as legitimate SMS"
          icon={ShieldCheck}
          tone="green"
        />
        <StatCard
          title="Model Accuracy"
          value={modelAcc}
          description="Evaluated on held-out test set"
          icon={Target}
          tone={modelReady ? 'green' : 'amber'}
        />
      </div>

      <div className="grid-2">
        <ChartCard
          title="Spam vs Ham Distribution"
          description="Distribution across user-analyzed SMS messages"
          badge={<span className="badge badge-neutral">Live SQLite Data</span>}
        >
          {totalAnalyzed === 0 ? (
            <EmptyState
              title="No Predictions Recorded Yet"
              description="Analyze an SMS message to populate the live Spam vs Ham distribution chart."
              action={
                <Link to="/detect" className="btn btn-primary btn-sm">
                  Analyze First SMS
                </Link>
              }
            />
          ) : (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={distributionData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E9ED" />
                  <XAxis dataKey="name" tick={{ fill: '#263344', fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#8792A0', fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={64}>
                    {distributionData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Prediction Activity Over Time"
          description="Daily count of SMS messages analyzed"
          badge={<span className="badge badge-neutral">Live SQLite Data</span>}
        >
          {activityData.length === 0 ? (
            <EmptyState
              title="No Activity Timeline Yet"
              description="Prediction activity by date will appear here once you classify SMS messages."
            />
          ) : (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <AreaChart data={activityData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E9ED" />
                  <XAxis dataKey="date" tick={{ fill: '#8792A0', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#8792A0', fontSize: 12 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="spam"
                    name="Spam"
                    stroke="#E56B70"
                    fill="#FDF0F1"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="ham"
                    name="Ham"
                    stroke="#35A77E"
                    fill="#EAF7F2"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>

      <div className="grid-main-aside">
        <ChartCard
          title="Recent SMS Predictions"
          description="Latest messages classified by the Naive Bayes pipeline"
          action={
            <Link to="/history" className="btn btn-secondary btn-sm">
              View All <ArrowRight size={14} />
            </Link>
          }
        >
          {recentPredictions.length === 0 ? (
            <EmptyState
              title="No Recent Predictions"
              description="Submit an SMS on the SMS Detection page to see classification history here."
              action={
                <Link to="/detect" className="btn btn-primary btn-sm">
                  Go to SMS Detection
                </Link>
              }
            />
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Message</th>
                    <th>Result</th>
                    <th>Confidence</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPredictions.map((item) => (
                    <tr key={item.id}>
                      <td style={{ maxWidth: 340 }}>
                        <div
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                          }}
                        >
                          {item.message}
                        </div>
                      </td>
                      <td>
                        <PredictionBadge label={item.predicted_label} />
                      </td>
                      <td>{(item.confidence * 100).toFixed(1)}%</td>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontSize: 12 }}>
                        {formatLocalTime(item.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ChartCard>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Model & Dataset Status</h2>
                <p className="card-description">Active machine learning environment</p>
              </div>
              <Database size={18} style={{ color: 'var(--primary-blue)' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span className="text-muted">Pipeline Status</span>
                <span className={`badge ${modelReady ? 'badge-ham' : 'badge-spam'}`}>
                  {modelReady ? 'Loaded & Ready' : 'Unavailable'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span className="text-muted">Algorithm</span>
                <span style={{ fontWeight: 500, textAlign: 'right' }}>
                  {stats?.model_status?.algorithm || 'Multinomial Naive Bayes'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span className="text-muted">Active Dataset</span>
                <span style={{ fontWeight: 500, textAlign: 'right' }}>
                  {datasetInfo?.name || 'Not loaded'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span className="text-muted">Dataset Records</span>
                <span style={{ fontWeight: 600 }}>
                  {datasetInfo?.total_records ? datasetInfo.total_records.toLocaleString() : '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title mb-16">Quick Navigation</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Link to="/performance" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
                <span>View Model Performance Metrics</span>
                <ArrowRight size={15} />
              </Link>
              <Link to="/dataset" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
                <span>Explore Training Dataset</span>
                <ArrowRight size={15} />
              </Link>
              <Link to="/algorithm" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
                <span>Learn Naive Bayes Algorithm</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
