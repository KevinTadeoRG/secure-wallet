import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { paymentApi } from '../services/api'

const METHOD_ICONS = {
  tarjeta: '💳',
  cuenta_bancaria: '🏦',
  clabe: '🔢',
  otro: '💰',
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [summary, setSummary] = useState({ total: 0, active: 0 })
  const [recent, setRecent]   = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    paymentApi.list({ page: 1, page_size: 3 })
      .then(({ data }) => {
        setRecent(data.items)
        setSummary({ total: data.total, active: data.items.filter(i => i.status === 'activo').length })
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="container" style={{ padding: '2rem 1.25rem' }}>
      {/* Welcome */}
      <div className="mb-2">
        <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>
          Hola, {user?.full_name?.split(' ')[0]} 👋
        </h1>
        <p style={{ color: 'var(--clr-muted)', marginTop: '.25rem' }}>
          Gestiona tus métodos de pago de forma segura.
        </p>
      </div>

      {/* Stats */}
      <div className="flex gap-2 mb-3" style={{ flexWrap: 'wrap' }}>
        <div className="card flex-col gap-1" style={{ flex: '1 1 160px' }}>
          <span style={{ color: 'var(--clr-muted)', fontSize: '.82rem' }}>Total métodos</span>
          <span style={{ fontSize: '2rem', fontWeight: 700 }}>{summary.total}</span>
        </div>
        <div className="card flex-col gap-1" style={{ flex: '1 1 160px' }}>
          <span style={{ color: 'var(--clr-muted)', fontSize: '.82rem' }}>Activos</span>
          <span style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--clr-success)' }}>
            {summary.active}
          </span>
        </div>
        <div className="card flex-col gap-1" style={{ flex: '1 1 160px' }}>
          <span style={{ color: 'var(--clr-muted)', fontSize: '.82rem' }}>Correo</span>
          <span style={{ fontSize: '.95rem', fontWeight: 600, wordBreak: 'break-all' }}>
            {user?.email}
          </span>
        </div>
      </div>

      {/* Recent methods */}
      <div className="page-header">
        <h2 className="page-title">Métodos recientes</h2>
        <Link to="/payment-methods" className="btn btn-ghost btn-sm">Ver todos</Link>
      </div>

      {loading ? (
        <div className="text-center" style={{ padding: '2rem' }}>
          <span className="spinner" />
        </div>
      ) : recent.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🪙</div>
          <p style={{ fontWeight: 600 }}>Sin métodos de pago</p>
          <p style={{ fontSize: '.9rem', marginTop: '.4rem' }}>
            <Link to="/payment-methods/new">Agrega tu primer método de pago</Link>
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {recent.map((pm) => (
            <Link key={pm.id} to={`/payment-methods/${pm.id}`} style={{ textDecoration: 'none' }}>
              <div className="pm-card">
                <span className="pm-icon">{METHOD_ICONS[pm.method_type] ?? '💰'}</span>
                <div className="pm-info">
                  <div className="pm-alias">{pm.alias}</div>
                  <div className="pm-meta">
                    {pm.institution} · {pm.currency} · <span className="mono">{pm.identifier_masked}</span>
                  </div>
                </div>
                <span className={`badge badge-${pm.status === 'activo' ? 'active' : 'inactive'}`}>
                  {pm.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Quick action */}
      <div className="mt-3">
        <Link to="/payment-methods/new" className="btn btn-primary">
          + Agregar método de pago
        </Link>
      </div>
    </div>
  )
}
