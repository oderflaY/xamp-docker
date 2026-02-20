import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Calendar, ChevronRight, Package } from 'lucide-react'

const Badge = ({ status }) => {
  const map = { PENDING: ['Pendiente', 'badge-pending'], CONFIRMED: ['Confirmada', 'badge-confirmed'], CANCELLED: ['Cancelada', 'badge-cancelled'], COMPLETED: ['Completada', 'badge-completed'] }
  const [label, cls] = map[status] || [status, '']
  return <span className={`badge ${cls}`}>{label}</span>
}

export default function Reservations() {
  const navigate = useNavigate()
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/reservations')
      .then(r => setReservations(r.data.data))
      .catch(() => toast.error('Error al cargar reservas'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="max-w-4xl mx-auto px-6 py-10"><p style={{ color: 'var(--text-muted)' }}>Cargando...</p></div>

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <h1 className="font-display text-4xl mb-8">Mis Reservas</h1>

      {reservations.length === 0 ? (
        <div className="card text-center py-20">
          <Package size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>No tienes reservas aún</p>
          <button className="btn-primary" onClick={() => navigate('/catalog')}>Explorar catálogo</button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {reservations.map(r => (
            <div key={r.id} className="card fade-in flex items-center gap-4 cursor-pointer"
                 style={{ transition: 'border-color 0.2s' }}
                 onClick={() => navigate(`/reservations/${r.id}`)}
                 onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
                 onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
              <div style={{ background: 'var(--bg-hover)', borderRadius: 8, padding: '0.75rem', flexShrink: 0 }}>
                <Calendar size={20} style={{ color: 'var(--accent)' }} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <span style={{ fontWeight: 600 }}>Reserva #{r.id}</span>
                  <Badge status={r.status} />
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
                  {r.start_date} → {r.end_date}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-xl" style={{ color: 'var(--accent)', margin: 0 }}>
                  ${parseFloat(r.total_amount).toFixed(2)}
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
                  {new Date(r.created_at).toLocaleDateString()}
                </p>
              </div>
              <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
