import { useEffect, useState } from 'react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Plus, Edit2, Trash2, Check, Package, Calendar, CreditCard } from 'lucide-react'

const tabs = ['Items', 'Reservas', 'Pagos']

const Badge = ({ status, type = 'reservation' }) => {
  const map = {
    reservation: { PENDING: ['Pendiente', 'badge-pending'], CONFIRMED: ['Confirmada', 'badge-confirmed'], CANCELLED: ['Cancelada', 'badge-cancelled'], COMPLETED: ['Completada', 'badge-completed'] },
    payment: { PENDING: ['Pendiente', 'badge-pending'], PAID: ['Pagado', 'badge-paid'], FAILED: ['Fallido', 'badge-cancelled'], EXPIRED: ['Expirado', 'badge-cancelled'] }
  }
  const [label, cls] = map[type]?.[status] || [status, '']
  return <span className={`badge ${cls}`}>{label}</span>
}

// ── ITEMS TAB ──────────────────────────────────────────────
function ItemsTab() {
  const [items, setItems]           = useState([])
  const [categories, setCategories] = useState([])
  const [showForm, setShowForm]     = useState(false)
  const [editing, setEditing]       = useState(null)
  const [form, setForm]             = useState({ name: '', description: '', price_per_day: '', total_stock: '', category_id: '' })
  const [saving, setSaving]         = useState(false)

  const fetch = async () => {
    const [it, ca] = await Promise.all([api.get('/items?page=1'), api.get('/categories')])
    setItems(it.data.data)
    setCategories(ca.data.data)
  }

  useEffect(() => { fetch() }, [])

  const openCreate = () => { setEditing(null); setForm({ name: '', description: '', price_per_day: '', total_stock: '', category_id: '' }); setShowForm(true) }
  const openEdit   = (item) => { setEditing(item.id); setForm({ name: item.name, description: item.description || '', price_per_day: item.price_per_day, total_stock: item.total_stock, category_id: item.category_id || '' }); setShowForm(true) }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) await api.put(`/items/${editing}`, form)
      else         await api.post('/items', form)
      toast.success(editing ? 'Item actualizado' : 'Item creado')
      setShowForm(false)
      fetch()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Desactivar este artículo?')) return
    try { await api.delete(`/items/${id}`); toast.success('Artículo desactivado'); fetch() }
    catch { toast.error('Error') }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="font-display text-2xl">Artículos</h2>
        <button className="btn-primary" onClick={openCreate}><Plus size={16} /> Nuevo</button>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Nombre', 'Categoría', 'Stock', 'Precio/día', 'Acciones'].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '0.75rem 1rem', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '0.75rem 1rem' }}>{item.name}</td>
                <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)' }}>{item.category_name || '—'}</td>
                <td style={{ padding: '0.75rem 1rem' }}>{item.total_stock}</td>
                <td style={{ padding: '0.75rem 1rem', color: 'var(--accent)' }}>${item.price_per_day}</td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <div className="flex gap-2">
                    <button className="btn-ghost" style={{ padding: '0.4rem 0.75rem' }} onClick={() => openEdit(item)}><Edit2 size={14} /></button>
                    <button className="btn-danger" onClick={() => handleDelete(item.id)}><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal form */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card w-full max-w-lg fade-in">
            <h2 className="font-display text-2xl mb-6">{editing ? 'Editar' : 'Nuevo'} artículo</h2>
            <form onSubmit={handleSave} className="flex flex-col gap-4">
              <div className="flex gap-4">
                <div className="flex-1">
                  <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Nombre</label>
                  <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div style={{ width: 160 }}>
                  <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Categoría</label>
                  <select className="input" value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })}>
                    <option value="">Sin cat.</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Descripción</label>
                <input className="input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Precio/día</label>
                  <input className="input" type="number" step="0.01" value={form.price_per_day} onChange={e => setForm({ ...form, price_per_day: e.target.value })} required />
                </div>
                <div className="flex-1">
                  <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem' }}>Stock total</label>
                  <input className="input" type="number" value={form.total_stock} onChange={e => setForm({ ...form, total_stock: e.target.value })} required />
                </div>
              </div>
              <div className="flex gap-3 mt-2">
                <button className="btn-primary flex-1 justify-center" type="submit" disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
                <button className="btn-ghost" type="button" onClick={() => setShowForm(false)}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ── RESERVATIONS TAB ───────────────────────────────────────
function ReservationsTab() {
  const [reservations, setReservations] = useState([])

  useEffect(() => {
    api.get('/reservations').then(r => setReservations(r.data.data))
  }, [])

  return (
    <div>
      <h2 className="font-display text-2xl mb-6">Todas las reservas</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['#', 'Cliente', 'Fechas', 'Total', 'Estado'].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '0.75rem 1rem', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reservations.map(r => (
              <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)' }}>#{r.id}</td>
                <td style={{ padding: '0.75rem 1rem' }}>{r.user_name}</td>
                <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{r.start_date} → {r.end_date}</td>
                <td style={{ padding: '0.75rem 1rem', color: 'var(--accent)', fontWeight: 600 }}>${parseFloat(r.total_amount).toFixed(2)}</td>
                <td style={{ padding: '0.75rem 1rem' }}><Badge status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── PAYMENTS TAB ───────────────────────────────────────────
function PaymentsTab() {
  const [reservations, setReservations] = useState([])
  const [confirming, setConfirming]     = useState(null)

  const fetch = () => api.get('/reservations').then(r => setReservations(r.data.data))
  useEffect(() => { fetch() }, [])

  const handleConfirm = async (paymentId) => {
    setConfirming(paymentId)
    try {
      await api.put(`/payments/${paymentId}/confirm`)
      toast.success('Pago confirmado')
      fetch()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error')
    } finally {
      setConfirming(null)
    }
  }

  // Necesitamos ver los pagos — cargamos detalle de cada reserva que tenga pagos pendientes
  // Simplificado: mostramos reservas PENDING con opción de confirmar pago
  return (
    <div>
      <h2 className="font-display text-2xl mb-6">Gestión de pagos</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
        Aquí aparecen las reservas con pagos pendientes de confirmar.
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Reserva', 'Cliente', 'Total', 'Estado reserva'].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '0.75rem 1rem', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reservations.filter(r => r.status === 'PENDING').map(r => (
              <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '0.75rem 1rem' }}>#{r.id}</td>
                <td style={{ padding: '0.75rem 1rem' }}>{r.user_name}</td>
                <td style={{ padding: '0.75rem 1rem', color: 'var(--accent)', fontWeight: 600 }}>${parseFloat(r.total_amount).toFixed(2)}</td>
                <td style={{ padding: '0.75rem 1rem' }}><Badge status={r.status} /></td>
              </tr>
            ))}
            {reservations.filter(r => r.status === 'PENDING').length === 0 && (
              <tr><td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Sin reservas pendientes</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── ADMIN MAIN ─────────────────────────────────────────────
export default function Admin() {
  const [tab, setTab] = useState(0)

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <h1 className="font-display text-4xl mb-8">Panel Admin</h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-8" style={{ borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
        {tabs.map((t, i) => (
          <button key={t} onClick={() => setTab(i)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.75rem 1.25rem', fontFamily: 'DM Sans, sans-serif', fontSize: '0.9rem', fontWeight: 500, color: tab === i ? 'var(--accent)' : 'var(--text-muted)', borderBottom: tab === i ? '2px solid var(--accent)' : '2px solid transparent', marginBottom: -1, transition: 'color 0.2s' }}>
            {t}
          </button>
        ))}
      </div>

      <div className="card">
        {tab === 0 && <ItemsTab />}
        {tab === 1 && <ReservationsTab />}
        {tab === 2 && <PaymentsTab />}
      </div>
    </div>
  )
}
