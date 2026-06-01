import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ConfirmModal from '../components/ConfirmModal'
import { paymentApi } from '../services/api'

const METHOD_ICONS = {
  tarjeta: '💳',
  cuenta_bancaria: '🏦',
  clabe: '🔢',
  otro: '💰',
}

const TYPE_LABELS = {
  tarjeta: 'Tarjeta',
  cuenta_bancaria: 'Cuenta bancaria',
  clabe: 'CLABE',
  otro: 'Otro',
}

export default function PaymentMethodsPage() {
  const navigate = useNavigate()

  const [data, setData]         = useState({ items: [], total: 0 })
  const [page, setPage]         = useState(1)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter]     = useState('')
  const [delTarget, setDelTarget]       = useState(null)   // {id, alias}
  const [delLoading, setDelLoading]     = useState(false)
  const PAGE_SIZE = 5

  const fetchList = () => {
    setLoading(true)
    setError('')
    const params = { page, page_size: PAGE_SIZE }
    if (statusFilter) params.status = statusFilter
    if (typeFilter)   params.method_type = typeFilter

    paymentApi.list(params)
      .then(({ data: d }) => setData(d))
      .catch(() => setError('No se pudo cargar la lista de métodos de pago.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchList() }, [page, statusFilter, typeFilter]) // eslint-disable-line

  const totalPages = Math.ceil(data.total / PAGE_SIZE)

  const handleDelete = async () => {
    if (!delTarget) return
    setDelLoading(true)
    try {
      await paymentApi.delete(delTarget.id)
      setDelTarget(null)
      if (data.items.length === 1 && page > 1) setPage((p) => p - 1)
      else fetchList()
    } catch {
      setError('Error al eliminar el método de pago.')
    } finally {
      setDelLoading(false)
    }
  }

  return (
    <div className="container" style={{ padding: '2rem 1.25rem' }}>
      <div className="page-header">
        <h1 className="page-title">Métodos de pago</h1>
        <Link to="/payment-methods/new" className="btn btn-primary">
          + Agregar
        </Link>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <select
          className="form-select"
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
        >
          <option value="">Todos los estados</option>
          <option value="activo">Activo</option>
          <option value="inactivo">Inactivo</option>
        </select>
        <select
          className="form-select"
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}
        >
          <option value="">Todos los tipos</option>
          <option value="tarjeta">Tarjeta</option>
          <option value="cuenta_bancaria">Cuenta bancaria</option>
          <option value="clabe">CLABE</option>
          <option value="otro">Otro</option>
        </select>
      </div>

      {error && <div className="alert alert-error mb-2">{error}</div>}

      {loading ? (
        <div className="text-center" style={{ padding: '3rem' }}>
          <span className="spinner" />
        </div>
      ) : data.items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🪙</div>
          <p style={{ fontWeight: 600 }}>Sin resultados</p>
          <p style={{ fontSize: '.9rem', marginTop: '.4rem' }}>
            <Link to="/payment-methods/new">Agrega un método de pago</Link>
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {data.items.map((pm) => (
            <div key={pm.id} className="pm-card" onClick={() => navigate(`/payment-methods/${pm.id}`)}>
              <span className="pm-icon">{METHOD_ICONS[pm.method_type] ?? '💰'}</span>
              <div className="pm-info">
                <div className="pm-alias">{pm.alias}</div>
                <div className="pm-meta">
                  {TYPE_LABELS[pm.method_type]} · {pm.institution} · {pm.currency}
                  {' · '}<span className="mono">{pm.identifier_masked}</span>
                </div>
              </div>
              <span className={`badge badge-${pm.status === 'activo' ? 'active' : 'inactive'}`}>
                {pm.status}
              </span>
              <div className="pm-actions" onClick={(e) => e.stopPropagation()}>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => navigate(`/payment-methods/${pm.id}`)}
                >
                  Ver
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => setDelTarget({ id: pm.id, alias: pm.alias })}
                >
                  Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="btn btn-ghost btn-sm"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            ← Anterior
          </button>
          <span className="page-info">Página {page} de {totalPages}</span>
          <button
            className="btn btn-ghost btn-sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Siguiente →
          </button>
        </div>
      )}

      {/* Delete confirm */}
      <ConfirmModal
        open={!!delTarget}
        title="¿Eliminar método de pago?"
        message={`El método "${delTarget?.alias}" será eliminado permanentemente de la lista. Esta acción no se puede deshacer.`}
        confirmLabel={delLoading ? 'Eliminando…' : 'Sí, eliminar'}
        danger
        onConfirm={handleDelete}
        onCancel={() => setDelTarget(null)}
      />
    </div>
  )
}
