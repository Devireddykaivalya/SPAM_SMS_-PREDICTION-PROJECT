import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  Cell,
} from 'recharts'
import { PieChart as PieIcon, RefreshCw } from 'lucide-react'
import { getAnalytics, extractErrorMessage } from '../services/api'
import ChartCard from '../components/ChartCard'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'

export default function SMSAnalytics() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchAnalytics = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await getAnalytics()
      setData(res)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  if (loading) return <LoadingSpinner message="Loading SMS analytics..." />
  if (error) return <ErrorMessage message={error} onRetry={fetchAnalytics} />

  const ds = data?.dataset_analytics
  const pred = data?.prediction_analytics

  const dsDistData = ds
    ? [
        { name: 'HAM (Legitimate)', count: ds.distribution.ham, color: '#35A77E' },
        { name: 'SPAM', count: ds.distribution.spam, color: '#E56B70' },
      ]
    : []

  const predActivity = pred?.activity_over_time || []

  return (
    <div>
      <div className="page-header-row">
        <div>
          <p className="page-subtitle">
            Linguistic patterns from the training dataset alongside real-time user prediction trends.
            Each chart clearly identifies its underlying data source.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={fetchAnalytics}>
          <RefreshCw size={15} />
          Refresh Analytics
        </button>
      </div>

      {!ds ? (
        <div className="card mb-20">
          <EmptyState
            icon={PieIcon}
            title="Training Dataset Analytics Unavailable"
            description="Train the model on the UCI SMS Spam Collection or upload a CSV dataset to generate dataset analytics."
            action={
              <Link to="/dataset" className="btn btn-primary btn-sm">
                Go to Dataset Explorer
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="grid-2">
            <ChartCard
              title="Spam vs Ham Distribution"
              description={`Average length — Spam: ${ds.average_length.spam} chars | Ham: ${ds.average_length.ham} chars`}
              badge={<span className="badge badge-blue">Source: Training Dataset</span>}
            >
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={dsDistData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9ED" />
                    <XAxis dataKey="name" tick={{ fill: '#263344', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#8792A0', fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={70}>
                      {dsDistData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Message Length Distribution"
              description="Character count buckets comparing Spam vs Ham SMS messages"
              badge={<span className="badge badge-blue">Source: Training Dataset</span>}
            >
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={ds.length_distribution} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9ED" />
                    <XAxis dataKey="range" tick={{ fill: '#263344', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#8792A0', fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="ham" name="Ham" fill="#35A77E" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="spam" name="Spam" fill="#E56B70" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="grid-2">
            <ChartCard
              title="Most Frequent Spam Words"
              description="Top non-stopword terms appearing in spam messages"
              badge={<span className="badge badge-blue">Source: Training Dataset</span>}
            >
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <BarChart
                    data={ds.top_spam_words}
                    layout="vertical"
                    margin={{ top: 5, right: 24, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9ED" />
                    <XAxis type="number" tick={{ fill: '#8792A0', fontSize: 11 }} />
                    <YAxis dataKey="word" type="category" width={80} tick={{ fill: '#263344', fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Occurrences" fill="#E56B70" radius={[0, 5, 5, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Most Frequent Ham Words"
              description="Top non-stopword terms appearing in legitimate messages"
              badge={<span className="badge badge-blue">Source: Training Dataset</span>}
            >
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <BarChart
                    data={ds.top_ham_words}
                    layout="vertical"
                    margin={{ top: 5, right: 24, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9ED" />
                    <XAxis type="number" tick={{ fill: '#8792A0', fontSize: 11 }} />
                    <YAxis dataKey="word" type="category" width={80} tick={{ fill: '#263344', fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Occurrences" fill="#35A77E" radius={[0, 5, 5, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="mb-20">
            <ChartCard
              title="Common Spam Indicators (% Prevalence)"
              description="Comparison of structural signals in Spam vs Ham messages"
              badge={<span className="badge badge-blue">Source: Training Dataset</span>}
            >
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={ds.spam_indicators} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9ED" />
                    <XAxis dataKey="indicator" tick={{ fill: '#263344', fontSize: 11 }} interval={0} angle={-10} textAnchor="end" height={60} />
                    <YAxis unit="%" tick={{ fill: '#8792A0', fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="spam_percentage" name="Spam %" fill="#E56B70" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="ham_percentage" name="Ham %" fill="#35A77E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>
        </>
      )}

      <ChartCard
        title="Spam & Ham Prediction Trends (Daily Activity)"
        description="Trends recorded from actual user predictions stored in SQLite"
        badge={<span className="badge badge-neutral">Source: User Prediction History</span>}
      >
        {predActivity.length === 0 ? (
          <EmptyState
            title="Insufficient User Prediction Data"
            description="No user predictions have been saved yet. Classify messages on the SMS Detection page to track live spam and ham prediction trends over time."
            action={
              <Link to="/detect" className="btn btn-primary btn-sm">
                Analyze an SMS
              </Link>
            }
          />
        ) : (
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <LineChart data={predActivity} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E9ED" />
                <XAxis dataKey="date" tick={{ fill: '#8792A0', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#8792A0', fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="spam"
                  name="Spam Predictions"
                  stroke="#E56B70"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="ham"
                  name="Ham Predictions"
                  stroke="#35A77E"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>
    </div>
  )
}
