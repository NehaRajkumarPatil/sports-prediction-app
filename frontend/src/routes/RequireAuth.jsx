import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth-context.js'

export default function RequireAuth({ children, roles }) {
  const { isReady, user } = useAuth()
  const location = useLocation()

  if (!isReady) {
    return <div className="grid min-h-screen place-items-center text-sm text-slate-400">Loading your session…</div>
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />
  }
  return children
}
