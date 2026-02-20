import { createContext, useContext, useState, useCallback } from 'react'
import api from '../services/api'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [cart, setCart]       = useState(null)
  const [loading, setLoading] = useState(false)

  const fetchCart = useCallback(async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/cart')
      setCart(data.data)
    } catch {
      setCart(null)
    } finally {
      setLoading(false)
    }
  }, [])

  const addItem = async (item) => {
    const { data } = await api.post('/cart', item)
    setCart(data.data)
  }

  const removeItem = async (id) => {
    const { data } = await api.delete(`/cart/${id}`)
    setCart(data.data)
  }

  const updateItem = async (id, quantity) => {
    const { data } = await api.put(`/cart/${id}`, { quantity })
    setCart(data.data)
  }

  const clearCart = () => setCart(null)

  const itemCount = cart?.items?.length ?? 0

  return (
    <CartContext.Provider value={{ cart, loading, itemCount, fetchCart, addItem, removeItem, updateItem, clearCart }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
