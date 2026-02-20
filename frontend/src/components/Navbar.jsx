import { Link, useNavigate, useLocation } from 'react-router-dom'
import { ShoppingCart, LogOut, User, LayoutDashboard, Package } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const { itemCount }    = useCart()
  const navigate         = useNavigate()
  const location         = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const isActive = (path) => location.pathname === path

  return (
    <nav style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border)' }}
         className="sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-16">

        {/* Logo */}
        <Link to="/" className="font-display text-xl no-underline"
              style={{ color: 'var(--accent)' }}>
          EventRenta
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-6">
          <Link to="/catalog"
                style={{ color: isActive('/catalog') ? 'var(--accent)' : 'var(--text-muted)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500, transition: 'color 0.2s' }}>
            Catálogo
          </Link>

          {user && (
            <Link to="/reservations"
                  style={{ color: isActive('/reservations') ? 'var(--accent)' : 'var(--text-muted)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500 }}>
              Mis Reservas
            </Link>
          )}

          {user?.role === 'ADMIN' && (
            <Link to="/admin"
                  style={{ color: isActive('/admin') ? 'var(--accent)' : 'var(--text-muted)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500 }}>
              Admin
            </Link>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link to="/cart" className="relative btn-ghost" style={{ padding: '0.5rem 0.75rem' }}>
                <ShoppingCart size={18} />
                {itemCount > 0 && (
                  <span style={{ background: 'var(--accent)', color: '#000', fontSize: '0.7rem', fontWeight: 700, borderRadius: '999px', padding: '0 5px', position: 'absolute', top: '-4px', right: '-4px', minWidth: '18px', textAlign: 'center' }}>
                    {itemCount}
                  </span>
                )}
              </Link>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{user.name}</span>
              <button className="btn-ghost" style={{ padding: '0.5rem 0.75rem' }} onClick={handleLogout}>
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost" style={{ textDecoration: 'none', padding: '0.5rem 1rem' }}>Entrar</Link>
              <Link to="/register" className="btn-primary" style={{ textDecoration: 'none', padding: '0.5rem 1rem' }}>Registrarse</Link>
            </>
          )}
        </div>

      </div>
    </nav>
  )
}
