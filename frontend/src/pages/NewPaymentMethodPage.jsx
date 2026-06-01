import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { paymentApi } from '../services/api'

const CURRENCIES = ['MXN', 'USD', 'EUR', 'CAD']

const IDENTIFIER_LABELS = {
  tarjeta: 'Número de tarjeta',
  cuenta_bancaria: 'Número de cuenta',
  clabe: 'CLABE interbancaria',
  otro: 'Identificador',
}

const IDENTIFIER_PLACEHOLDERS = {
  tarjeta: '4111 1111 1111 1111',
  cuenta_bancaria: '123456789',
  clabe: '002180700178067816',
  otro: 'Identificador único',
}

export default function NewPaymentMethodPage() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    method_type: 'tarjeta',
    alias: '',
    institution: '',
    currency: 'MXN',
    identifier: '',
  })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  // Strip spaces from identifier (card numbers are often typed with spaces)
  const handleIdentifierChange = (e) => {
    const raw = e.target.value.replace(/\s+/g, '')
    setForm((f) => ({ ...f, identifier: raw }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      await paymentApi.create(form)
      setSuccess('Método de pago registrado exitosamente.')
      setTimeout(() => navigate('/payment-methods'), 1200)
    } catch (err) {
      const detail = err.response?.data?.detail
      if (Array.isArray(detail)) {
        setError(detail.map((d) => d.msg).join(' '))
      } else {
        setError(detail || 'Error al registrar el método de pago.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container" style={{ padding: '2rem 1.25rem', maxWidth: 560 }}>
      <div className="page-header">
        <h1 className="page-title">Nuevo método de pago</h1>
        <Link to="/payment-methods" className="btn btn-ghost btn-sm">← Volver</Link>
      </div>

      {error   && <div className="alert alert-error mb-2">{error}</div>}
      {success && <div className="alert alert-success mb-2">{success}</div>}

      <div className="card">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">

          <div className="form-group">
            <label className="form-label">Tipo de método</label>
            <select className="form-select" value={form.method_type} onChange={set('method_type')}>
              <option value="tarjeta">💳 Tarjeta</option>
              <option value="cuenta_bancaria">🏦 Cuenta bancaria</option>
              <option value="clabe">🔢 CLABE</option>
              <option value="otro">💰 Otro</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Alias</label>
            <input
              className="form-input"
              placeholder="ej. Mi Visa principal"
              value={form.alias}
              onChange={set('alias')}
              required
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Institución</label>
            <input
              className="form-input"
              placeholder="ej. BBVA, Banorte, Santander"
              value={form.institution}
              onChange={set('institution')}
              required
              maxLength={150}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Moneda</label>
            <select className="form-select" value={form.currency} onChange={set('currency')}>
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              {IDENTIFIER_LABELS[form.method_type]}
              <span style={{ color: 'var(--clr-warning)', marginLeft: '.4rem', fontSize: '.78rem' }}>
                🔒 Cifrado al guardar
              </span>
            </label>
            <input
              className="form-input mono"
              placeholder={IDENTIFIER_PLACEHOLDERS[form.method_type]}
              value={form.identifier}
              onChange={handleIdentifierChange}
              required
              minLength={4}
              autoComplete="off"
            />
            <span style={{ color: 'var(--clr-muted)', fontSize: '.78rem' }}>
              Solo se mostrará los últimos 4 dígitos en la lista.
            </span>
          </div>

          <div className="flex gap-2 mt-1" style={{ justifyContent: 'flex-end' }}>
            <Link to="/payment-methods" className="btn btn-ghost">Cancelar</Link>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" /> : 'Guardar método'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
