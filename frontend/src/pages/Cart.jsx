import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Trash2, ShoppingBag, ArrowRight, Package } from 'lucide-react'

export default function Cart() {
  const { cart, loading, fetchCart, removeItem, updateItem } = useCart()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)

  useEffect(() => { fetchCart() }, [])

  const handleRemove = async (id) => {
    try { await removeItem(id); toast.success('Item eliminado') }
    catch { toast.error('Error al eliminar') }
  }

  const handleUpdateQty = async (id, qty) => {
    if (qty < 1) return
    try { await updateItem(id, qty) }
    catch (err) { toast.error(err.response?.data?.error || 'Error') }
  }

  const handleCreateReservation = async () => {
    setCreating(true)
    try {
      const { data } = await api.post('/reservations')
      toast.success('¡Reserva creada!')
      navigate(`/reservations/${data.data.id}`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al crear reserva')
    } finally {
      setCreating(false)
    }
  }

  if (loading) return <div className="max-w-3xl mx-auto px-6 py-10"><p style={{ color: 'var(--text-muted)' }}>Cargando...</p></div>

  const empty = !cart || cart.items?.length === 0

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <h1 className="font-display text-4xl mb-8">Carrito</h1>

      {empty ? (
        <div className="card text-center py-20">
          <Package size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Tu carrito está vacío</p>
          <button className="btn-primary" onClick={() => navigate('/catalog')}>Ver catálogo</button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-4 mb-6">
            {cart.items.map(item => (
              <div key={item.id} className="card flex gap-4 items-start fade-in" style={{ padding: '1rem 1.25rem' }}>
                <div style={{ background: 'var(--bg-hover)', borderRadius: 8, width: 56, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Package size={24} style={{ color: 'var(--text-muted)' }} />
                </div>
                <div className="flex-1">
                  <h3 style={{ margin: '0 0 0.25rem', fontSize: '1rem' }}>{item.item_name}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
                    {item.start_date} → {item.end_date} · {item.days} día{item.days > 1 ? 's' : ''}
                  </p>
                  <p style={{ color: 'var(--accent)', fontSize: '0.85rem', marginTop: 4 }}>
                    ${item.price_per_day}/día
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <input type="number" min={1} value={item.quantity} className="input"
                    style={{ width: 64, padding: '0.4rem', textAlign: 'center' }}
                    onChange={e => handleUpdateQty(item.id, parseInt(e.target.value))} />
                  <span style={{ color: 'var(--text)', fontWeight: 600, minWidth: 80, textAlign: 'right' }}>
                    ${parseFloat(item.subtotal).toFixed(2)}
                  </span>
                  <button className="btn-danger" onClick={() => handleRemove(item.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Resumen */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <div className="flex justify-between items-center mb-6">
              <span style={{ color: 'var(--text-muted)' }}>Total estimado</span>
              <span className="font-display text-2xl" style={{ color: 'var(--accent)' }}>
                ${parseFloat(cart.total).toFixed(2)}
              </span>
            </div>
            <button className="btn-primary w-full justify-center" onClick={handleCreateReservation} disabled={creating}>
              <ShoppingBag size={16} />
              {creating ? 'Creando reserva...' : 'Confirmar reserva'}
              <ArrowRight size={16} />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
