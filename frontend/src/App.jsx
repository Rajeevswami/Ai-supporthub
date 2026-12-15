import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireAuth, RequireRole } from './components/ProtectedRoute.jsx'
import MainLayout from './layouts/MainLayout.jsx'
import Admin from './pages/Admin.jsx'
import Agent from './pages/Agent.jsx'
import Customer from './pages/Customer.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'

export default function App() {
  return (
    <Routes>
      {/* Public: the first thing anyone sees */}
      <Route path="/login" element={<Login />} />

      {/* Everything below requires a valid session */}
      <Route element={<RequireAuth />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/customer" element={<Customer />} />
          <Route
            path="/agent"
            element={
              <RequireRole roles={['agent', 'admin']}>
                <Agent />
              </RequireRole>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireRole roles={['admin']}>
                <Admin />
              </RequireRole>
            }
          />
        </Route>
      </Route>

      {/* Unknown URL: send to the guard, which sends to /login when signed out */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
