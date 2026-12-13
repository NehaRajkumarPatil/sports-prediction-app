import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { useAuth } from './context/auth-context.js'
import RequireAuth from './routes/RequireAuth.jsx'
import AdminLayout from './components/admin/AdminLayout.jsx'
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx'
import AdminUsersPage from './pages/admin/AdminUsersPage.jsx'
import AdminSportsPage from './pages/admin/AdminSportsPage.jsx'
import AdminTeamsPage from './pages/admin/AdminTeamsPage.jsx'
import AdminMatchesPage from './pages/admin/AdminMatchesPage.jsx'
import AdminResultsPage from './pages/admin/AdminResultsPage.jsx'
import AdminPredictionsPage from './pages/admin/AdminPredictionsPage.jsx'
import LoginPage from './pages/auth/LoginPage.jsx'
import RegisterPage from './pages/auth/RegisterPage.jsx'
import DashboardPage from './pages/user/DashboardPage.jsx'
import ProfilePage from './pages/user/ProfilePage.jsx'
import CompletedMatchesPage from './pages/user/CompletedMatchesPage.jsx'
import MatchDetailsPage from './pages/user/MatchDetailsPage.jsx'

function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={user?.role === 'admin' ? '/admin' : user ? '/dashboard' : '/login'} replace />
}

function GuestRoute({ children }) {
  const { isReady, user } = useAuth()
  if (!isReady) {
    return <div className="grid min-h-screen place-items-center text-sm text-slate-400">Loading your session…</div>
  }
  if (user) {
    return <HomeRedirect />
  }
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route
        path="/login"
        element={
          <GuestRoute>
            <LoginPage />
          </GuestRoute>
        }
      />
      <Route
        path="/register"
        element={
          <GuestRoute>
            <RegisterPage />
          </GuestRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <RequireAuth roles={['user']}>
            <DashboardPage />
          </RequireAuth>
        }
      />
      <Route
        path="/profile"
        element={
          <RequireAuth roles={['user']}>
            <ProfilePage />
          </RequireAuth>
        }
      />
      <Route
        path="/results"
        element={
          <RequireAuth roles={['user']}>
            <CompletedMatchesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/matches/:id"
        element={
          <RequireAuth roles={['user']}>
            <MatchDetailsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/admin"
        element={
          <RequireAuth roles={['admin']}>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="sports" element={<AdminSportsPage />} />
        <Route path="teams" element={<AdminTeamsPage />} />
        <Route path="matches" element={<AdminMatchesPage />} />
        <Route path="results" element={<AdminResultsPage />} />
        <Route path="predictions" element={<AdminPredictionsPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
