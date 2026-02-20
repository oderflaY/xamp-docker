import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'
import toast from 'react-hot-toast'
import { ArrowLeft, Package, CreditCard, X } from 'lucide-react'

const Badge = ({ status, type = 'reservation' }) => {
  const map = {
    reservation: { PENDING: ['Pendiente', 'badge-pending'], CONFIRMED: ['Confirmada', 'badge-confirmed'], CANCELLED: ['Cancelada', 'badge-cancelled'], COMPLETED: ['Completada', 'badge-completed'] },
    payment: { PENDING: ['Pendiente', 'badge-pending'], PAID: ['Pagado', 'badge-paid'], FAILED: ['Fallido', 'badge-cancelled'], EXPIRED: ['Expirado', 'badge-cancelled'] }
  }
  const [label, cls] = map[type][status] || [status, '']
  return <span className={`badge ${cls}`}>{label}</span>
}

export default function ReservationDetail() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const [reservation, setReservation] = useState(null)
  const [loading, setLoading]         = useState(true)
  const [showPayment, setShowPayment] = useState(false)
  const [payForm, setPayForm]         = useState({ type: 'TOTAL', method: 'OXXO', amount: '' })
  const [paying, setPaying]           = useState(false)
  const [cancelling, setCancelling]   = useState(false)

  const fetch = () => {
    api.get(`/reservations/${id}`)
      .then(r => { setReservation(r.data.data); setPayForm(f => ({ ...f, amount: r.data.data.total_amount })) })
      .catch(() => toast.error('Reserva no encontrada'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetch() }, [id])

  const handlePay = async (e) => {
    e.preventDefault()
    setPaying(true)
    try {
      await api.post('/payments', { reservation_id: parseInt(id), ...payForm, amount: parseFloat(payForm.amount) })
      toast.success('Pago generado correctamente')
      setShowPayment(false)
      fetch()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al generar pago')
    } finally {
      setPaying(false)
    }
  }

  const handleCancel = async () => {
    if (!confirm('¿Cancelar esta reserva?')) return
    setCancelling(true)
    try {
      await api.put(`/reservations/${id}/cancel`)
      toast.success('Reserva cancelada')
      fetch()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <div className="max-w-3xl mx-auto px-6 py-10"><p style={{ color: 'var(--text-muted)' }}>Cargando...</p></div>
  if (!reservation) return null

  const canPay    = reservation.status === 'PENDING' && !reservation.payments?.find(p => p.status === 'PENDING' || p.status === 'PAID')
  const canCancel = ['PENDING', 'CONFIRMED'].includes(reservation.status)

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <button className="btn-ghost mb-6" onClick={() => navigate('/reservations')}>
        <ArrowLeft size={16} /> Volver
      </button>

      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="font-display text-4xl mb-1">Reserva #{reservation.id}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {reservation.start_date} → {reservation.end_date}
          </p>
        </div>
        <Badge status={reservation.status} />
      </div>

      {/* Items */}
      <div className="card mb-6">
        <h2 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: '1rem' }}>Artículos</h2>
        <div className="flex flex-col gap-3">
          {reservation.items?.map(item => (
            <div key={item.id} className="flex items-center gap-3" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <Package size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              <div className="flex-1">
                <span style={{ fontWeight: 500 }}>{item.item_name}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginLeft: 8 }}>
                  x{item.quantity} · {item.days} día{item.days > 1 ? 's' : ''} · ${item.price_per_day}/día
                </span>
              </div>
              <span style={{ fontWeight: 600 }}>${parseFloat(item.subtotal).toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-4 pt-2">
          <span style={{ color: 'var(--text-muted)' }}>Total</span>
          <span className="font-display text-2xl" style={{ color: 'var(--accent)' }}>
            ${parseFloat(reservation.total_amount).toFixed(2)}
          </span>
        </div>
      </div>

      {/* Pagos */}
      <div className="card mb-6">
        <h2 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: '1rem' }}>Pagos</h2>
        {reservation.payments?.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Sin pagos registrados</p>
        ) : (
          reservation.payments?.map(p => (
            <div key={p.id} className="flex items-center justify-between gap-4 mb-3">
              <div>
                <span style={{ fontWeight: 500 }}>{p.type} · {p.method}</span>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
                  Ref: {p.reference_code}
                  {p.expires_at && ` · Expira: ${new Date(p.expires_at).toLocaleDateString()}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span style={{ fontWeight: 600 }}>${parseFloat(p.amount).toFixed(2)}</span>
                <Badge status={p.status} type="payment" />
              </div>
            </div>
          ))
        )}
      </div>

      {/* Acciones */}
      <div className="flex gap-3 flex-wrap">
        {canPay && (
          <button className="btn-primary" onClick={() => setShowPayment(true)}>
            <CreditCard size={16} /> Generar pago
          </button>
        )}
        {canCancel && (
          <button className="btn-danger" onClick={handleCancel} disabled={cancelling}>
            <X size={14} /> {cancelling ? 'Cancelando...' : 'Cancelar reserva'}
          </button>
        )}
      </div>

      {/* Modal pago */}
      {showPayment && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card w-full max-w-md fade-in">
            <h2 className="font-display text-2xl mb-6">Generar pago</h2>
            <form onSubmit={handlePay} className="flex flex-col gap-4">
              <div>
                <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Tipo</label>
                <select className="input" value={payForm.type} onChange={e => setPayForm({ ...payForm, type: e.target.value })}>
                  <option value="TOTAL">Pago total</option>
                  <option value="ANTICIPO">Anticipo</option>
                </select>
              </div>
              <div>
                <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Método</label>
                <select className="input" value={payForm.method} onChange={e => setPayForm({ ...payForm, method: e.target.value })}>
                  <option value="OXXO">OXXO</option>
                  <option value="CARD">Tarjeta</option>
                  <option value="TRANSFER">Transferencia</option>
                </select>
              </div>
              <div>
                <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Monto</label>
                <input className="input" type="number" step="0.01" value={payForm.amount}
                  onChange={e => setPayForm({ ...payForm, amount: e.target.value })} required />
              </div>
              <div className="flex gap-3 mt-2">
                <button className="btn-primary flex-1 justify-center" type="submit" disabled={paying}>
                  {paying ? 'Generando...' : 'Confirmar'}
                </button>
                <button className="btn-ghost" type="button" onClick={() => setShowPayment(false)}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
