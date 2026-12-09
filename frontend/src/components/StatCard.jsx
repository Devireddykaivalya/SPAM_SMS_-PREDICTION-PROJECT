import React from 'react'

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  tone = 'blue',
}) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <span className="stat-card-title">{title}</span>
        {Icon && (
          <div className={`stat-icon-box ${tone}`}>
            <Icon size={19} />
          </div>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {description && <div className="stat-desc">{description}</div>}
    </div>
  )
}
