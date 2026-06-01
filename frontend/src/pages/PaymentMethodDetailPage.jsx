import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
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

export default function PaymentMethodDetailPage() {
  const { id }     = useParams()
  const navigate   = useNavigate()

  const [pm, setPm]           = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')
  const [showId, setShowId]   = useState(false)   // reveal / hide identifier

  const [showDelete, setShowDelete]   = useState(false)
  const [delLoading, setDelLoading]   = useState(false)
  const [statusLoading, setStatusLoading] = useState(false)

  const fetchDetail = () => {
    setLoading(true)
    paymentApi.get(id)
      .then(({ data }) => setPm(data))
      .catch(() => setError('No se encontró el método de pago.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchDetail() }, [id]) // eslint-disable-line

  const handleToggleStatus = async () => {
    if (!pm) return
    const next = pm.status === 'activo' ? 'inactivo' : 'activo'
    setStatusLoading(true)
    try {
      const { data } = await paymentApi.setStatus(id, next)
      setPm((p) => ({ ...p, status: data.status }))
    } catch {
      setError('Error al cambiar el estado.')
    } finally {
      setStatusLoading(false)
    }
  }

  const handleDelete = async () => {
    setDelLoading(true)
    try {
      await paymentApi.delete(id)
      navigate('/payment-methods')
    } catch {
      setError('Error al eliminar el método de pago.')
      setDelLoading(false)
    }
  }

  if (loading) return (
    <div className="text-center" style={{ padding: '4rem' }}>
      <span className="spinner" />
    </div>
  )

  if (error) return (
    <div className="container" style={{ padding: '2rem 1.25rem' }}>
      <div className="alert alert-error mb-2">{error}</div>
      <Link to="/payment-methods" className="btn btn-ghost btn-sm">← Volver</Link>
    </div>
  )

  const created = new Date(pm.created_at).toLocaleString('es-MX')
  const updated = new Date(pm.updated_at).toLocaleString('es-MX')

  return (
    <div className="container" style={{ padding: '2rem 1.25rem', maxWidth: 600 }}>
      <div className="page-header">
        <h1 className="page-title">
          {METHOD_ICONS[pm.method_type]} {pm.alias}
        </h1>
        <Link to="/payment-methods" className="btn btn-ghost btn-sm">← Volver</Link>
      </div>

      <div className="card mb-2">
        <div className="detail-row">
          <span className="detail-label">Tipo</span>
          <span className="detail-value">{TYPE_LABELS[pm.method_type]}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Alias</span>
          <span className="detail-value">{pm.alias}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Institución</span>
          <span className="detail-value">{pm.institution}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Moneda</span>
          <span className="detail-value">{pm.currency}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Identificador</span>
          <span className="detail-value flex items-center gap-1" style={{ justifyContent: 'flex-end' }}>
            <span className="mono">
              {showId ? pm.identifier : pm.identifier_masked}
            </span>
            <button
              className="btn btn-ghost btn-sm"
              style={{ padding: '.25rem .55rem', fontSize: '.75rem' }}
              onClick={() => setShowId((v) => !v)}
            >
              {showId ? 'Ocultar' : '👁 Ver'}
            </button>
          </span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Estado</span>
          <span className="detail-value">
            <span className={`badge badge-${pm.status === 'activo' ? 'active' : 'inactive'}`}>
              {pm.status}
            </span>
          </span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Creado</span>
          <span className="detail-value">{created}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Actualizado</span>
          <span className="detail-value">{updated}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
        <button
          className="btn btn-ghost"
          onClick={handleToggleStatus}
          disabled={statusLoading}
        >
          {statusLoading
            ? <span className="spinner" />
            : pm.status === 'activo' ? '⏸ Desactivar' : '▶ Activar'}
        </button>
        <button className="btn btn-danger" onClick={() => setShowDelete(true)}>
          🗑 Eliminar
        </button>
      </div>

      <ConfirmModal
        open={showDelete}
        title="¿Eliminar método de pago?"
        message={`"${pm.alias}" será eliminado. Esta acción no se puede deshacer.`}
        confirmLabel={delLoading ? 'Eliminando…' : 'Sí, eliminar'}
        danger
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </div>
  )
}
