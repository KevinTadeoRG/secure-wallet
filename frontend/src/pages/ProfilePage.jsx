import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  if (!user) return null

  const joined = new Date(user.created_at).toLocaleDateString('es-MX', {
    year: 'numeric', month: 'long', day: 'numeric',
  })

  return (
    <div className="container" style={{ padding: '2rem 1.25rem', maxWidth: 600 }}>
      <h1 className="page-title mb-2">Mi perfil</h1>

      <div className="card mb-2">
        {/* Avatar placeholder */}
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{
            width: 72, height: 72, borderRadius: '50%',
            background: 'var(--clr-primary)', display: 'inline-flex',
            alignItems: 'center', justifyContent: 'center',
            fontSize: '2rem', color: '#fff', fontWeight: 700,
          }}>
            {user.full_name.charAt(0).toUpperCase()}
          </div>
        </div>

        <div className="detail-row">
          <span className="detail-label">Nombre completo</span>
          <span className="detail-value">{user.full_name}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Correo electrónico</span>
          <span className="detail-value">{user.email}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Estado de cuenta</span>
          <span className="detail-value">
            <span className={`badge badge-${user.is_active ? 'active' : 'inactive'}`}>
              {user.is_active ? 'Activa' : 'Inactiva'}
            </span>
          </span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Miembro desde</span>
          <span className="detail-value">{joined}</span>
        </div>
      </div>

      <button className="btn btn-danger" onClick={handleLogout}>
        Cerrar sesión
      </button>
    </div>
  )
}
