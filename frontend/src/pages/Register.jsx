import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import toast from 'react-hot-toast'
import { UserPlus } from 'lucide-react'

export default function Register() {
  const { register }  = useAuth()
  const { fetchCart } = useCart()
  const navigate      = useNavigate()
  const [form, setForm]       = useState({ name: '', email: '', password: '', phone: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await register(form)
      await fetchCart()
      toast.success('Cuenta creada correctamente')
      navigate('/catalog')
    } catch (err) {
      const fields = err.response?.data?.fields
      const msg    = fields ? Object.values(fields).flat().join(', ') : err.response?.data?.error
      toast.error(msg || 'Error al registrarse')
    } finally {
      setLoading(false)
    }
  }

  const field = (label, key, type = 'text', placeholder = '') => (
    <div>
      <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>{label}</label>
      <input className="input" type={type} placeholder={placeholder}
        value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}
        required={key !== 'phone'} />
    </div>
  )

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card fade-in w-full max-w-md">

        <div className="text-center mb-8">
          <h1 className="font-display text-3xl mb-2" style={{ color: 'var(--accent)' }}>Crear cuenta</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Únete a EventRenta</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {field('Nombre completo', 'name', 'text', 'Juan Pérez')}
          {field('Email', 'email', 'email', 'tu@email.com')}
          {field('Contraseña', 'password', 'password', 'Mínimo 6 caracteres')}
          {field('Teléfono (opcional)', 'phone', 'tel', '614 000 0000')}

          <button className="btn-primary w-full justify-center mt-2" type="submit" disabled={loading}>
            <UserPlus size={16} />
            {loading ? 'Creando cuenta...' : 'Registrarse'}
          </button>
        </form>

        <p className="text-center mt-6" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Inicia sesión</Link>
        </p>

      </div>
    </div>
  )
}
