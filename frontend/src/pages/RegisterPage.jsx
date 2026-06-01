import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm]       = useState({ full_name: '', email: '', password: '', confirm: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (form.password !== form.confirm) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setLoading(true)
    try {
      await register(form.email, form.password, form.full_name)
      navigate('/')
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        (Array.isArray(err.response?.data?.detail)
          ? err.response.data.detail.map((d) => d.msg).join(' ')
          : 'Error al registrarse.')
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-box">
        <div className="auth-logo">💳</div>
        <h1 className="auth-title">Crear cuenta</h1>
        <p className="auth-subtitle">Administra tus métodos de pago de forma segura</p>

        {error && <div className="alert alert-error mb-2">{error}</div>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <div className="form-group">
            <label className="form-label">Nombre completo</label>
            <input
              className="form-input"
              placeholder="Juan García"
              value={form.full_name}
              onChange={set('full_name')}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Correo electrónico</label>
            <input
              type="email"
              className="form-input"
              placeholder="juan@ejemplo.com"
              value={form.email}
              onChange={set('email')}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Contraseña</label>
            <input
              type="password"
              className="form-input"
              placeholder="Mín. 8 chars, una mayúscula y un número"
              value={form.password}
              onChange={set('password')}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Confirmar contraseña</label>
            <input
              type="password"
              className="form-input"
              placeholder="Repite la contraseña"
              value={form.confirm}
              onChange={set('confirm')}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary w-full mt-1" disabled={loading}>
            {loading ? <span className="spinner" /> : 'Crear cuenta'}
          </button>
        </form>

        <div className="divider">o</div>
        <p className="text-center" style={{ color: 'var(--clr-muted)', fontSize: '.9rem' }}>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login">Inicia sesión</Link>
        </p>
      </div>
    </div>
  )
}
