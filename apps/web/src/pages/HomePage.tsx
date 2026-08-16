import { Link } from 'react-router-dom'

function HomePage() {
  return (
    <div className="container">
      <section className="hero">
        <h1>Анна Смирнова</h1>
        <p className="hero-sub">Парикмахер-стилист · Запись онлайн</p>
        <p>
          Стрижки, окрашивание, укладки и уход за волосами.
          Выберите удобное время — и приходите.
        </p>
        <Link className="btn btn-lg" to="/book">
          Записаться на приём
        </Link>
      </section>

      <section className="home-links">
        <Link to="/prices" className="home-card">
          <h3>Прайс-лист</h3>
          <p className="muted">Услуги и цены на все виды работ.</p>
        </Link>
        <Link to="/works" className="home-card">
          <h3>Мои работы</h3>
          <p className="muted">Фото стрижек, окрашиваний и укладок.</p>
        </Link>
      </section>
    </div>
  )
}

export default HomePage
