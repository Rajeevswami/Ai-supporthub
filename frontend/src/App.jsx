import { Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout.jsx'
import Home from './pages/Home.jsx'
import Customer from './pages/Customer.jsx'
import Agent from './pages/Agent.jsx'
import Admin from './pages/Admin.jsx'

export default function App() {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/customer" element={<Customer />} />
        <Route path="/agent" element={<Agent />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </MainLayout>
  )
}
