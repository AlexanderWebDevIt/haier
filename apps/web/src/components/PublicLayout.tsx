import { Link } from 'react-router-dom'

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="page">
      <header className="public-header">
        <Link to="/" className="brand">
          Lubava Studio
        </Link>
        <nav>
          <Link to="/prices">Прайс</Link>
          <Link to="/works">Мои работы</Link>
          <Link to="/book">Запись</Link>
          <Link to="/my-bookings">Мои записи</Link>
        </nav>
      </header>
      <main>{children}</main>
      <footer className="public-footer">© {new Date().getFullYear()} Lubava Studio</footer>
    </div>
  )
}
