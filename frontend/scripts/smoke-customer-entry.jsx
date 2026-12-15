import React from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../src/context/AuthContext.jsx'
import Customer from '../src/pages/Customer.jsx'

export function mountCustomer() {
  const container = document.getElementById('root')
  return createRoot(container).render(
    <React.StrictMode>
      <MemoryRouter initialEntries={['/customer']}>
        <AuthProvider>
          <Customer />
        </AuthProvider>
      </MemoryRouter>
    </React.StrictMode>,
  )
}
