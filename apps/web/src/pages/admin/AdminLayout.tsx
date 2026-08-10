import { Outlet } from 'react-router-dom'

function AdminLayout() {
  return (
    <div>
      <header className="admin-header">
        <strong>Кабинет мастера</strong>
      </header>
      <Outlet />
    </div>
  )
}

export default AdminLayout
