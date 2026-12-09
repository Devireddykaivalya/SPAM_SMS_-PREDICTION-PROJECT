import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Send,
  Trash2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Info,
  Clock,
  Loader2,
  AlertTriangle,
} from 'lucide-react'
import { predictSMS, extractErrorMessage } from '../services/api'
import PredictionBadge from '../components/PredictionBadge'

const MAX_LEN = 2000

const EXAMPLE_MESSAGES = [
  {
    label: 'Example 1 (Promotional / Prize)',
    text: 'Congratulations! You have won a free prize. Call now to claim your reward.',
  },
  {
    label: 'Example 2 (Conversational)',
    text: 'Hey, are we still meeting at the library tomorrow?',
  },
]

export default function SMSDetection({ health, onPredictionSaved }) {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const modelUnavailable = health && health?.model?.model_loaded === false

  const handlePredict = async (e) => {
    e.preventDefault()
    setError('')

    const trimmed = message.trim()
    if (!trimmed) {
      setError('Please enter an SMS message before running classification.')
      return
    }
    if (trimmed.length > MAX_LEN) {
      setError(`Message exceeds the maximum limit of ${MAX_LEN} characters.`)
      return
    }

    setLoading(true)
    try {
      const data = await predictSMS(trimmed)
      setResult(data)
      if (onPredictionSaved) {
        onPredictionSaved()
      }
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleClear = () => {
    setMessage('')
    setError('')
    setResult(null)
  }

  const isSpam = result?.predicted_label === 'SPAM'

  return (
    <div>
      <div className="page-header-row">
        <div>
          <p className="page-subtitle">
            Enter an SMS message below to classify it as SPAM or HAM using the trained Multinomial Naive Bayes pipeline.
          </p>
        </div>
      </div>

      {modelUnavailable && (
        <div className="alert alert-warning mb-20">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Prediction Unavailable:</strong> No trained model is currently loaded on the backend.
            Please run <code>python train_model.py</code> inside the <code>backend</code> directory, or upload a CSV dataset in{' '}
            <Link to="/dataset" style={{ textDecoration: 'underline', fontWeight: 600 }}>
              Dataset Explorer
            </Link>{' '}
            to train the classifier.
          </div>
        </div>
      )}

      <div className="grid-main-aside">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">SMS Message Input</h2>
              <p className="card-description">
                Paste or type any SMS message, or test with the sample messages below.
              </p>
            </div>
          </div>

          <form onSubmit={handlePredict}>
            <textarea
              className="textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enter or paste your SMS message here..."
              maxLength={MAX_LEN + 100}
              aria-label="SMS message text"
            />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 8,
                marginBottom: 16,
                fontSize: 12,
                color: message.length > MAX_LEN ? 'var(--spam-red)' : 'var(--text-secondary)',
              }}
            >
              <span>Max length: {MAX_LEN} characters</span>
              <span>
                {message.length} / {MAX_LEN} characters
              </span>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || modelUnavailable}
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Classifying SMS...
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    Predict SMS
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClear}
                disabled={loading}
              >
                <Trash2 size={15} />
                Clear
              </button>
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border-color)',
                paddingTop: 14,
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 8,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Sparkles size={14} />
                Try Sample Messages (classified live by the trained model):
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {EXAMPLE_MESSAGES.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setMessage(ex.text)
                      setError('')
                    }}
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>
          </form>

          {error && (
            <div className="alert alert-error mt-16" role="alert">
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>{error}</div>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Classification Result</h2>
              <p className="card-description">Probabilistic Naive Bayes inference</p>
            </div>
            {result && <PredictionBadge label={result.predicted_label} />}
          </div>

          {!result ? (
            <div
              style={{
                padding: '36px 16px',
                textAlign: 'center',
                color: 'var(--text-secondary)',
              }}
            >
              <ShieldCheck size={36} style={{ opacity: 0.35, marginBottom: 10 }} />
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                Awaiting SMS Submission
              </div>
              <div style={{ fontSize: 13 }}>
                Enter a message and click <strong>Predict SMS</strong> to view the predicted class,
                probabilities, and feature explanation.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                className={`alert ${isSpam ? 'alert-error' : 'alert-success'}`}
                style={{ alignItems: 'center' }}
              >
                {isSpam ? <ShieldAlert size={26} /> : <ShieldCheck size={26} />}
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>
                    {isSpam ? 'SPAM DETECTED' : 'HAM (LEGITIMATE MESSAGE)'}
                  </div>
                  <div style={{ fontSize: 13 }}>
                    Model Confidence:{' '}
                    <strong>{(result.confidence * 100).toFixed(2)}%</strong>
                  </div>
                </div>
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 13,
                    marginBottom: 5,
                  }}
                >
                  <span style={{ fontWeight: 600 }}>Spam Probability</span>
                  <span className="mono">{(result.spam_probability * 100).toFixed(2)}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill spam"
                    style={{ width: `${(result.spam_probability * 100).toFixed(1)}%` }}
                  />
                </div>
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 13,
                    marginBottom: 5,
                  }}
                >
                  <span style={{ fontWeight: 600 }}>Ham Probability</span>
                  <span className="mono">{(result.ham_probability * 100).toFixed(2)}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill ham"
                    style={{ width: `${(result.ham_probability * 100).toFixed(1)}%` }}
                  />
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 13,
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: 4 }}>Model Explanation</div>
                <p style={{ color: 'var(--text-primary)' }}>{result.explanation}</p>

                {result.top_features && result.top_features.length > 0 && (
                  <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {result.top_features.map((feat) => (
                      <span
                        key={feat.token}
                        className={`badge ${
                          feat.direction === 'spam' ? 'badge-spam' : 'badge-ham'
                        }`}
                      >
                        {feat.token}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Clock size={13} />
                  {new Date(result.timestamp).toLocaleString()}
                </span>
                <span>Record ID #{result.prediction_id}</span>
              </div>

              <div className="alert alert-info" style={{ fontSize: 12 }}>
                <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  Machine-learning predictions are probabilistic and may not always be correct. Avoid
                  sharing sensitive information with unknown senders.
                </span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
