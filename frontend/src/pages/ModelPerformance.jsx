import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Target,
  CheckCircle2,
  Crosshair,
  Award,
  Cpu,
  RefreshCw,
} from 'lucide-react'
import { getModelPerformance, extractErrorMessage } from '../services/api'
import StatCard from '../components/StatCard'
import ChartCard from '../components/ChartCard'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'

export default function ModelPerformance() {
  const [perf, setPerf] = useState(null)
  const [notTrained, setNotTrained] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchPerformance = useCallback(async () => {
    setLoading(true)
    setError('')
    setNotTrained(false)
    try {
      const data = await getModelPerformance()
      setPerf(data)
    } catch (err) {
      if (err?.response?.status === 404) {
        setNotTrained(true)
      } else {
        setError(extractErrorMessage(err))
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPerformance()
  }, [fetchPerformance])

  if (loading) return <LoadingSpinner message="Loading model evaluation metrics..." />

  if (notTrained) {
    return (
      <div className="card">
        <EmptyState
          icon={Cpu}
          title="Model Evaluation Unavailable"
          description="No trained Naive Bayes model metrics were found. Run train_model.py in the backend or upload and train on a dataset in Dataset Explorer."
          action={
            <Link to="/dataset" className="btn btn-primary">
              Go to Dataset Explorer
            </Link>
          }
        />
      </div>
    )
  }

  if (error) return <ErrorMessage message={error} onRetry={fetchPerformance} />

  const metrics = perf?.metrics || {}
  const cm = perf?.confusion_matrix || {}
  const report = perf?.classification_report || {}

  return (
    <div>
      <div className="page-header-row">
        <div>
          <p className="page-subtitle">
            Reproducible evaluation metrics calculated strictly on the stratified held-out testing split.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={fetchPerformance}>
          <RefreshCw size={15} />
          Refresh Metrics
        </button>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Accuracy"
          value={`${((metrics.accuracy || 0) * 100).toFixed(2)}%`}
          description="Overall correct predictions"
          icon={Target}
          tone="blue"
        />
        <StatCard
          title="Precision (Spam)"
          value={`${((metrics.precision || 0) * 100).toFixed(2)}%`}
          description="Predicted spam that is truly spam"
          icon={Crosshair}
          tone="green"
        />
        <StatCard
          title="Recall (Spam)"
          value={`${((metrics.recall || 0) * 100).toFixed(2)}%`}
          description="Actual spam successfully caught"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="F1-Score (Spam)"
          value={`${((metrics.f1_score || 0) * 100).toFixed(2)}%`}
          description="Harmonic mean of precision & recall"
          icon={Award}
          tone="blue"
        />
      </div>

      <div className="grid-2">
        <ChartCard
          title="Confusion Matrix (Held-Out Test Set)"
          description={`Evaluated on ${perf.testing_samples?.toLocaleString()} unseen test messages`}
        >
          <div className="cm-grid">
            <div />
            <div style={{ textAlign: 'center', fontWeight: 600, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Predicted: HAM
            </div>
            <div style={{ textAlign: 'center', fontWeight: 600, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Predicted: SPAM
            </div>

            <div style={{ fontWeight: 600, fontSize: 12.5, color: 'var(--text-secondary)', paddingRight: 8 }}>
              Actual: HAM
            </div>
            <div className="cm-cell tn">
              <div className="cm-number">{cm.true_negative ?? 0}</div>
              <div className="cm-label">True Negative (TN)</div>
            </div>
            <div className="cm-cell fp">
              <div className="cm-number">{cm.false_positive ?? 0}</div>
              <div className="cm-label">False Positive (FP)</div>
            </div>

            <div style={{ fontWeight: 600, fontSize: 12.5, color: 'var(--text-secondary)', paddingRight: 8 }}>
              Actual: SPAM
            </div>
            <div className="cm-cell fn">
              <div className="cm-number">{cm.false_negative ?? 0}</div>
              <div className="cm-label">False Negative (FN)</div>
            </div>
            <div className="cm-cell tp">
              <div className="cm-number">{cm.true_positive ?? 0}</div>
              <div className="cm-label">True Positive (TP)</div>
            </div>
          </div>

          <div
            style={{
              marginTop: 14,
              padding: 12,
              borderRadius: 8,
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
              fontSize: 12.5,
            }}
          >
            <strong>Why FP & FN Matter:</strong> A <em>False Positive</em> flags a legitimate SMS
            (like an OTP or bank alert) as spam, whereas a <em>False Negative</em> allows a phishing
            or scam SMS into the inbox. Balancing precision and recall minimizes both risks.
          </div>
        </ChartCard>

        <ChartCard
          title="Model Configuration & Training Metadata"
          description="Saved Scikit-learn pipeline parameters"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span className="text-muted">Algorithm</span>
              <span style={{ fontWeight: 600, textAlign: 'right' }}>{perf.algorithm}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span className="text-muted">Vectorizer</span>
              <span style={{ textAlign: 'right' }}>{perf.vectorizer}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span className="text-muted">Laplace Smoothing (α)</span>
              <span className="mono">{perf.laplace_alpha}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span className="text-muted">Vocabulary Size</span>
              <span className="mono">{perf.vocabulary_size?.toLocaleString()} features</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span className="text-muted">Training Samples (80%)</span>
              <span className="mono">{perf.training_samples?.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span className="text-muted">Testing Samples (20%)</span>
              <span className="mono">{perf.testing_samples?.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span className="text-muted">Random Seed (Stratified)</span>
              <span className="mono">{perf.random_state}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span className="text-muted">Model Training Date</span>
              <span>
                {perf.trained_at ? new Date(perf.trained_at).toLocaleString() : '—'}
              </span>
            </div>
          </div>
        </ChartCard>
      </div>

      <div className="grid-2">
        <ChartCard
          title="Scikit-learn Classification Report"
          description="Per-class precision, recall, F1-score, and support"
        >
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Class / Average</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th>F1-Score</th>
                  <th>Support</th>
                </tr>
              </thead>
              <tbody>
                {['ham', 'spam', 'macro avg', 'weighted avg'].map((key) => {
                  const row = report[key]
                  if (!row || typeof row !== 'object') return null
                  return (
                    <tr key={key}>
                      <td style={{ fontWeight: 600, textTransform: 'uppercase' }}>{key}</td>
                      <td className="mono">{(row.precision * 100).toFixed(2)}%</td>
                      <td className="mono">{(row.recall * 100).toFixed(2)}%</td>
                      <td className="mono">{(row.f1_score * 100).toFixed(2)}%</td>
                      <td className="mono">{row.support}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </ChartCard>

        <ChartCard
          title="Understanding Evaluation Metrics"
          description="Plain-language guide for academic review"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <div>
              <strong>Accuracy:</strong> Percentage of total test SMS messages classified correctly
              (TP + TN) / Total. Because SMS datasets have more Ham than Spam, accuracy alone is not enough.
            </div>
            <div>
              <strong>Precision:</strong> Out of all messages predicted as SPAM, how many were truly
              spam: TP / (TP + FP). High precision prevents legitimate texts from being blocked.
            </div>
            <div>
              <strong>Recall:</strong> Out of all actual SPAM messages in the test set, how many did
              the model catch: TP / (TP + FN). High recall prevents spam from reaching users.
            </div>
            <div>
              <strong>F1-Score:</strong> Combines Precision and Recall into a single balanced metric:
              2 × (Precision × Recall) / (Precision + Recall).
            </div>
          </div>
        </ChartCard>
      </div>
    </div>
  )
}
