import React from 'react'

export default function ChartCard({
  title,
  description,
  badge,
  action,
  children,
}) {
  return (
    <section className="card">
      <div className="card-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h2 className="card-title">{title}</h2>
            {badge}
          </div>
          {description && <p className="card-description">{description}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
      <div>{children}</div>
    </section>
  )
}
