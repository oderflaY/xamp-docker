import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute'
import Navbar from './components/Navbar'

import Login            from './pages/Login'
import Register         from './pages/Register'
import Catalog          from './pages/Catalog'
import Cart             from './pages/Cart'
import Reservations     from './pages/Reservations'
import ReservationDetail from './pages/ReservationDetail'
import Admin            from './pages/Admin'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              style: { background: '#111', color: '#f0ede8', border: '1px solid #222', fontFamily: 'DM Sans, sans-serif' },
              success: { iconTheme: { primary: '#d4a853', secondary: '#0a0a0a' } }
            }}
          />
          <Navbar />
          <Routes>
            <Route path="/"              element={<Navigate to="/catalog" replace />} />
            <Route path="/login"         element={<Login />} />
            <Route path="/register"      element={<Register />} />
            <Route path="/catalog"       element={<Catalog />} />
            <Route path="/cart"          element={<ProtectedRoute><Cart /></ProtectedRoute>} />
            <Route path="/reservations"  element={<ProtectedRoute><Reservations /></ProtectedRoute>} />
            <Route path="/reservations/:id" element={<ProtectedRoute><ReservationDetail /></ProtectedRoute>} />
            <Route path="/admin"         element={<AdminRoute><Admin /></AdminRoute>} />
            <Route path="*"              element={<Navigate to="/catalog" replace />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
