import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { Search, Calendar, ShoppingCart, ChevronLeft, ChevronRight, Package } from 'lucide-react'

export default function Catalog() {
  const { user }   = useAuth()
  const { addItem } = useCart()
  const navigate    = useNavigate()

  const [items, setItems]           = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading]       = useState(true)
  const [pagination, setPagination] = useState({})
  const [filters, setFilters]       = useState({ category: '', start_date: '', end_date: '', page: 1 })
  const [addingId, setAddingId]     = useState(null)
  const [quantities, setQuantities] = useState({})

  useEffect(() => {
    api.get('/categories').then(r => setCategories(r.data.data))
  }, [])

  useEffect(() => {
    fetchItems()
  }, [filters])

  const fetchItems = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filters.category)   params.set('category', filters.category)
      if (filters.start_date) params.set('start_date', filters.start_date)
      if (filters.end_date)   params.set('end_date', filters.end_date)
      params.set('page', filters.page)
      const { data } = await api.get(`/items?${params}`)
      setItems(data.data)
      setPagination(data.pagination)
    } finally {
      setLoading(false)
    }
  }

  const handleAddToCart = async (item) => {
    if (!user) { toast.error('Inicia sesión para agregar al carrito'); navigate('/login'); return }
    if (!filters.start_date || !filters.end_date) { toast.error('Selecciona las fechas del evento primero'); return }
    const qty = quantities[item.id] || 1
    setAddingId(item.id)
    try {
      await addItem({ item_id: item.id, quantity: qty, start_date: filters.start_date, end_date: filters.end_date })
      toast.success(`${item.name} agregado al carrito`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al agregar')
    } finally {
      setAddingId(null)
    }
  }

  const today = new Date().toISOString().split('T')[0]

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">

      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-4xl mb-2">Catálogo</h1>
        <p style={{ color: 'var(--text-muted)' }}>Selecciona las fechas de tu evento y elige el mobiliario</p>
      </div>

      {/* Filtros */}
      <div className="card mb-8 flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-48">
          <label style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'block', marginBottom: '0.4rem' }}>
            <Calendar size={12} style={{ display: 'inline', marginRight: 4 }} />FECHA INICIO
          </label>
          <input className="input" type="date" min={today}
            value={filters.start_date}
            onChange={e => setFilters({ ...filters, start_date: e.target.value, page: 1 })} />
        </div>
        <div className="flex-1 min-w-48">
          <label style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'block', marginBottom: '0.4rem' }}>
            <Calendar size={12} style={{ display: 'inline', marginRight: 4 }} />FECHA FIN
          </label>
          <input className="input" type="date" min={filters.start_date || today}
            value={filters.end_date}
            onChange={e => setFilters({ ...filters, end_date: e.target.value, page: 1 })} />
        </div>
        <div className="flex-1 min-w-48">
          <label style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'block', marginBottom: '0.4rem' }}>CATEGORÍA</label>
          <select className="input" value={filters.category}
            onChange={e => setFilters({ ...filters, category: e.target.value, page: 1 })}>
            <option value="">Todas</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      {/* Fecha seleccionada */}
      {filters.start_date && filters.end_date && (
        <div className="mb-6 px-4 py-2 rounded-lg inline-flex items-center gap-2"
             style={{ background: '#1a1400', border: '1px solid var(--accent)', color: 'var(--accent)', fontSize: '0.85rem' }}>
          <Calendar size={14} />
          Mostrando disponibilidad del {filters.start_date} al {filters.end_date}
        </div>
      )}

      {/* Grid de items */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card" style={{ height: 280, background: 'var(--bg-hover)', animation: 'pulse 1.5s infinite' }} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20">
          <Package size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--text-muted)' }}>No hay artículos disponibles</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map(item => {
            const available = parseInt(item.available_stock ?? item.total_stock)
            const qty = quantities[item.id] || 1
            return (
              <div key={item.id} className="card fade-in flex flex-col gap-3" style={{ padding: '1.25rem' }}>
                <div style={{ background: 'var(--bg-hover)', borderRadius: 8, height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Package size={40} style={{ color: 'var(--text-muted)' }} />
                </div>
                <div>
                  <p style={{ fontSize: '0.7rem', color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 1 }}>{item.category_name}</p>
                  <h3 style={{ margin: '0.25rem 0', fontSize: '1rem', fontWeight: 600 }}>{item.name}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>{item.description}</p>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-display text-lg" style={{ color: 'var(--accent)' }}>${item.price_per_day}/día</span>
                  <span style={{ color: available > 0 ? 'var(--success)' : 'var(--danger)', fontSize: '0.8rem' }}>
                    {available > 0 ? `${available} disp.` : 'Sin stock'}
                  </span>
                </div>
                {available > 0 && (
                  <div className="flex gap-2 items-center">
                    <input type="number" min={1} max={available} value={qty} className="input"
                      style={{ width: 70, padding: '0.5rem', textAlign: 'center' }}
                      onChange={e => setQuantities({ ...quantities, [item.id]: parseInt(e.target.value) || 1 })} />
                    <button className="btn-primary flex-1 justify-center" style={{ padding: '0.5rem' }}
                      disabled={addingId === item.id} onClick={() => handleAddToCart(item)}>
                      <ShoppingCart size={14} />
                      {addingId === item.id ? '...' : 'Agregar'}
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Paginación */}
      {pagination.pages > 1 && (
        <div className="flex justify-center gap-3 mt-10">
          <button className="btn-ghost" disabled={filters.page <= 1}
            onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>
            <ChevronLeft size={16} />
          </button>
          <span style={{ color: 'var(--text-muted)', lineHeight: '2.5rem', fontSize: '0.9rem' }}>
            {filters.page} / {pagination.pages}
          </span>
          <button className="btn-ghost" disabled={filters.page >= pagination.pages}
            onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>
            <ChevronRight size={16} />
          </button>
        </div>
      )}

    </div>
  )
}
