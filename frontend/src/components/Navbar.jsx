import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <NavLink to="/" className="navbar-brand">
        💳 SecureWallet
      </NavLink>

      {user && (
        <div className="navbar-nav">
          <NavLink to="/"                className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            Inicio
          </NavLink>
          <NavLink to="/payment-methods" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            Métodos de pago
          </NavLink>
          <NavLink to="/profile"         className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            Perfil
          </NavLink>
          <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
            Salir
          </button>
        </div>
      )}
    </nav>
  )
}
