import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { fetchServices } from '../api/public'

function PricesPage() {
  const { data: services, isLoading, isError } = useQuery({
    queryKey: ['services'],
    queryFn: fetchServices,
  })

  return (
    <div className="container">
      <h2>Прайс-лист</h2>
      <p className="muted">
        Точную стоимость озвучит мастер после консультации — цена зависит от
        длины и состояния волос.
      </p>

      {isLoading && <p>Загрузка услуг…</p>}
      {isError && <p className="error">Не удалось загрузить прайс.</p>}
      {services && services.length === 0 && <p>Прайс пока пуст.</p>}

      <ul className="service-list prices-list">
        {services?.map((s) => (
          <li key={s.id} className="service-item">
            <div>
              <span className="service-name">{s.name}</span>
              <span className="service-duration">{s.durationMin} мин</span>
              {s.description && <span className="muted">{s.description}</span>}
            </div>
            <div className="service-right">
              <span className="service-price">{s.price} ₽</span>
              <Link className="btn btn-sm" to={`/book?service=${s.id}`}>
                Записаться
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default PricesPage
