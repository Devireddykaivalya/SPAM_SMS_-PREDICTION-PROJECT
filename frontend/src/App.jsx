import React, { useState, useEffect, useCallback } from 'react'
import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import Overview from './pages/Overview'
import SMSDetection from './pages/SMSDetection'
import PredictionHistory from './pages/PredictionHistory'
import DatasetExplorer from './pages/DatasetExplorer'
import Algorithm from './pages/Algorithm'
import ModelPerformance from './pages/ModelPerformance'
import SMSAnalytics from './pages/SMSAnalytics'
import Documentation from './pages/Documentation'
import Settings from './pages/Settings'
import { getHealth } from './services/api'

const ROUTE_META = {
  '/': { title: 'Overview Dashboard', breadcrumb: 'Overview' },
  '/detect': { title: 'SMS Detection', breadcrumb: 'SMS Detection' },
  '/history': { title: 'Prediction History', breadcrumb: 'Prediction History' },
  '/dataset': { title: 'Dataset Explorer', breadcrumb: 'Dataset Explorer' },
  '/algorithm': { title: 'Naive Bayes Algorithm', breadcrumb: 'Naive Bayes Algorithm' },
  '/performance': { title: 'Model Performance', breadcrumb: 'Model Performance' },
  '/analytics': { title: 'SMS Analytics', breadcrumb: 'SMS Analytics' },
  '/documentation': { title: 'Project Documentation', breadcrumb: 'Documentation' },
  '/settings': { title: 'Settings & Diagnostics', breadcrumb: 'Settings' },
}

export default function App() {
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('sms_shield_sidebar_collapsed') === 'true'
    } catch {
      return false
    }
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [health, setHealth] = useState(null)

  const refreshHealth = useCallback(async () => {
    try {
      const data = await getHealth()
      setHealth(data)
    } catch {
      setHealth({ status: 'offline', model: { model_loaded: false } })
    }
  }, [])

  useEffect(() => {
    refreshHealth()
  }, [refreshHealth])

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('sms_shield_sidebar_collapsed', String(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }

  const meta = ROUTE_META[location.pathname] || ROUTE_META['/']

  return (
    <div className="app-layout">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className={`main-wrapper ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <Header
          title={meta.title}
          breadcrumb={meta.breadcrumb}
          health={health}
          onOpenMobile={() => setMobileOpen(true)}
        />

        <main className="page-content">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route
              path="/detect"
              element={<SMSDetection health={health} onPredictionSaved={refreshHealth} />}
            />
            <Route
              path="/history"
              element={<PredictionHistory onHistoryCleared={refreshHealth} />}
            />
            <Route
              path="/dataset"
              element={<DatasetExplorer onModelUpdated={refreshHealth} />}
            />
            <Route path="/algorithm" element={<Algorithm />} />
            <Route path="/performance" element={<ModelPerformance />} />
            <Route path="/analytics" element={<SMSAnalytics />} />
            <Route path="/documentation" element={<Documentation />} />
            <Route
              path="/settings"
              element={
                <Settings
                  sidebarCollapsed={collapsed}
                  onToggleSidebarCollapse={handleToggleCollapse}
                  onRefreshGlobalHealth={refreshHealth}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}
