import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import toast from 'react-hot-toast'
import { LogIn } from 'lucide-react'

export default function Login() {
  const { login }    = useAuth()
  const { fetchCart } = useCart()
  const navigate      = useNavigate()
  const [form, setForm]       = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(form.email, form.password)
      await fetchCart()
      toast.success(`Bienvenido, ${user.name}`)
      navigate(user.role === 'ADMIN' ? '/admin' : '/catalog')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card fade-in w-full max-w-md">

        <div className="text-center mb-8">
          <h1 className="font-display text-3xl mb-2" style={{ color: 'var(--accent)' }}>EventRenta</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Inicia sesión para continuar</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Email</label>
            <input className="input" type="email" placeholder="tu@email.com"
              value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div>
            <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Contraseña</label>
            <input className="input" type="password" placeholder="••••••"
              value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
          </div>

          <button className="btn-primary w-full justify-center mt-2" type="submit" disabled={loading}>
            <LogIn size={16} />
            {loading ? 'Entrando...' : 'Iniciar sesión'}
          </button>
        </form>

        <p className="text-center mt-6" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          ¿No tienes cuenta?{' '}
          <Link to="/register" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Regístrate</Link>
        </p>

      </div>
    </div>
  )
}
