// Entry used by scripts/smoke-login.mjs — renders one route of the real app.
import React from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { RequireAuth, RequireRole } from '../src/components/ProtectedRoute.jsx'
import { AuthProvider } from '../src/context/AuthContext.jsx'
import Login from '../src/pages/Login.jsx'
import Admin from '../src/pages/Admin.jsx'

export function mountAt(path) {
  const container = document.getElementById('root')
  const root = createRoot(container)
  root.render(
    <React.StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<RequireAuth />}>
              <Route path="/" element={<div id="home-marker">HOME</div>} />
              <Route
                path="/admin"
                element={
                  <RequireRole roles={['admin']}>
                    <Admin />
                  </RequireRole>
                }
              />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </React.StrictMode>,
  )
  return root
}
