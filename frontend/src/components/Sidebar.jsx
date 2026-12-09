import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  ShieldCheck,
  LayoutDashboard,
  MessageSquareWarning,
  History,
  Database,
  BrainCircuit,
  BarChart3,
  PieChart,
  BookOpen,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

export const NAV_ITEMS = [
  { path: '/', label: 'Overview', icon: LayoutDashboard, section: 'Workspace' },
  { path: '/detect', label: 'SMS Detection', icon: MessageSquareWarning, section: 'Workspace' },
  { path: '/history', label: 'Prediction History', icon: History, section: 'Workspace' },
  { path: '/dataset', label: 'Dataset Explorer', icon: Database, section: 'Machine Learning' },
  { path: '/algorithm', label: 'Naive Bayes Algorithm', icon: BrainCircuit, section: 'Machine Learning' },
  { path: '/performance', label: 'Model Performance', icon: BarChart3, section: 'Machine Learning' },
  { path: '/analytics', label: 'SMS Analytics', icon: PieChart, section: 'Machine Learning' },
  { path: '/documentation', label: 'Documentation', icon: BookOpen, section: 'System' },
  { path: '/settings', label: 'Settings', icon: Settings, section: 'System' },
]

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const sections = ['Workspace', 'Machine Learning', 'System']

  return (
    <>
      <div
        className={`sidebar-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
      />
      <aside
        className={`sidebar ${collapsed ? 'collapsed' : ''} ${
          mobileOpen ? 'mobile-open' : ''
        }`}
      >
        <div className="sidebar-brand">
          <NavLink to="/" className="brand-link" onClick={onCloseMobile}>
            <div className="brand-logo">
              <ShieldCheck size={20} />
            </div>
            <div className="brand-text">
              <span className="brand-name">SMS SHIELD</span>
              <span className="brand-tagline">Naive Bayes Classifier</span>
            </div>
          </NavLink>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary Navigation">
          {sections.map((section) => (
            <React.Fragment key={section}>
              <div className="nav-section-label">{section}</div>
              {NAV_ITEMS.filter((item) => item.section === section).map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      `nav-item ${isActive ? 'active' : ''}`
                    }
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon size={18} className="nav-item-icon" />
                    <span className="nav-item-label">{item.label}</span>
                  </NavLink>
                )
              })}
            </React.Fragment>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div>Multinomial Naive Bayes</div>
          <div>Academic ML Dashboard v1.0</div>
        </div>
      </aside>
    </>
  )
}
