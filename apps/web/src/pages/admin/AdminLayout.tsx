import { Navigate, Outlet, Link, useNavigate } from 'react-router-dom'
import { getToken, getUser, clearSession } from '../../utils/auth'
import type { LoginResult } from '../../api/auth'

function AdminLayout() {
  const navigate = useNavigate()
  const token = getToken()
  const user = getUser<LoginResult['user']>()

  if (!token) {
    return <Navigate to="/admin/login" replace />
  }

  return (
    <div className="page">
      <header className="admin-header">
        <Link to="/admin" className="brand">
          Lubava Admin
        </Link>
        <nav>
          <Link to="/admin">Календарь</Link>
          <Link to="/admin/services">Услуги</Link>
          <Link to="/admin/works">Галерея</Link>
        </nav>
        <div className="admin-user">
          {user?.name && <span>{user.name}</span>}
          <button
            className="btn btn-sm btn-outline"
            onClick={() => {
              clearSession()
              navigate('/admin/login', { replace: true })
            }}
          >
            Выйти
          </button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}

export default AdminLayout
