import { Link } from 'react-router-dom'

function HomePage() {
  return (
    <main className="container">
      <h1>Анна Смирнова</h1>
      <p>Парикмахер-стилист. Запись на удобное время онлайн.</p>
      <Link className="btn" to="/book">
        Записаться
      </Link>
      <Link className="btn btn-outline" to="/my-bookings">
        Мои записи
      </Link>
    </main>
  )
}

export default HomePage
