import { Routes, Route, Outlet } from 'react-router-dom'
import PublicLayout from './components/PublicLayout'
import HomePage from './pages/HomePage'
import BookPage from './pages/BookPage'
import MyBookingsPage from './pages/MyBookingsPage'
import PricesPage from './pages/PricesPage'
import WorksPage from './pages/WorksPage'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import AdminLayout from './pages/admin/AdminLayout'
import AdminCalendarPage from './pages/admin/AdminCalendarPage'
import AdminServicesPage from './pages/admin/AdminServicesPage'
import AdminWorksPage from './pages/admin/AdminWorksPage'

function App() {
  return (
    <Routes>
      <Route element={<PublicLayout><Outlet /></PublicLayout>}>
        <Route path="/" element={<HomePage />} />
        <Route path="/book" element={<BookPage />} />
        <Route path="/my-bookings" element={<MyBookingsPage />} />
        <Route path="/prices" element={<PricesPage />} />
        <Route path="/works" element={<WorksPage />} />
      </Route>
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminCalendarPage />} />
        <Route path="services" element={<AdminServicesPage />} />
        <Route path="works" element={<AdminWorksPage />} />
      </Route>
    </Routes>
  )
}

export default App
