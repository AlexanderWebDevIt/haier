import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import {
  createBooking,
  fetchAvailableRange,
  fetchAvailableSlots,
  fetchServices,
} from '../api/public'
import type { BookingResult } from '../types'
import { addDays, formatDateHuman, toDateStr, weekdayShort } from '../utils/date'

const RANGE_DAYS = 21

function BookPage() {
  const [params] = useSearchParams()
  const initialService = Number(params.get('service') ?? 0)

  const [serviceId, setServiceId] = useState<number>(initialService || 0)
  const [date, setDate] = useState<string>('')
  const [time, setTime] = useState<string>('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [created, setCreated] = useState<BookingResult | null>(null)
  const [submitError, setSubmitError] = useState('')
  const [busy, setBusy] = useState(false)

  const { data: services } = useQuery({ queryKey: ['services'], queryFn: fetchServices })

  const service = services?.find((s) => s.id === serviceId)

  const from = toDateStr(new Date())
  const to = toDateStr(addDays(new Date(), RANGE_DAYS))

  const { data: range } = useQuery({
    queryKey: ['available-range', from, to, serviceId],
    queryFn: () => fetchAvailableRange(from, to, serviceId),
    enabled: serviceId > 0,
  })

  const { data: slots } = useQuery({
    queryKey: ['available', date, serviceId],
    queryFn: () => fetchAvailableSlots(date, serviceId),
    enabled: serviceId > 0 && !!date,
  })

  const dayMap = useMemo(
    () => new Map((range?.days ?? []).map((d) => [d.date, d])),
    [range],
  )

  const days = useMemo(() => {
    const list: Date[] = []
    for (let i = 0; i < RANGE_DAYS; i++) list.push(addDays(new Date(), i))
    return list
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!service || !date || !time) return
    setBusy(true)
    setSubmitError('')
    try {
      const result = await createBooking({
        name,
        phone,
        serviceId: service.id,
        date,
        time,
      })
      setCreated(result)
    } catch (err) {
      setSubmitError(
        (err as { response?: { data?: { message?: string } } }).response?.data
          ?.message ?? 'Не удалось создать запись',
      )
    } finally {
      setBusy(false)
    }
  }

  if (created) {
    return (
      <div className="container narrow">
        <div className="success-card">
          <h2>Вы записаны!</h2>
          <p>
            {created.clientName}, ждём вас{' '}
            <strong>{formatDateHuman(new Date(created.startAt))}</strong> в{' '}
            <strong>
              {new Date(created.startAt).getHours()}:
              {String(new Date(created.startAt).getMinutes()).padStart(2, '0')}
            </strong>
          </p>
          <p className="muted">
            {created.serviceName} · {created.price} ₽
          </p>
          <p className="muted">
            Номер записи: #{created.id}. Сохраните его для отмены или переноса.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="container narrow">
      <h2>Запись на приём</h2>

      <div className="steps">
        <div className={`step ${!service ? 'active' : 'done'}`}>1. Услуга</div>
        <div className={`step ${service && !date ? 'active' : service ? 'done' : ''}`}>
          2. Дата
        </div>
        <div className={`step ${service && date && !time ? 'active' : service && date ? 'done' : ''}`}>
          3. Время
        </div>
        <div className={`step ${service && date && time ? 'active' : ''}`}>4. Контакты</div>
      </div>

      {/* Шаг 1: услуга */}
      <section className="step-block">
        <div className="service-picker">
          {services?.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`service-card ${s.id === serviceId ? 'selected' : ''}`}
              onClick={() => {
                setServiceId(s.id)
                setDate('')
                setTime('')
              }}
              style={{ borderColor: s.id === serviceId ? s.color : undefined }}
            >
              <span className="service-name">{s.name}</span>
              <span className="muted">
                {s.durationMin} мин · {s.price} ₽
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Шаг 2: дата */}
      {service && (
        <section className="step-block">
          <h3>Выберите дату</h3>
          {range && range.days.every((d) => !d.available) && (
            <p className="error">На ближайшие 3 недели нет свободных окон.</p>
          )}
          <div className="date-strip">
            {days.map((d) => {
              const info = dayMap.get(toDateStr(d))
              const disabled = !info?.available
              return (
                <button
                  key={toDateStr(d)}
                  type="button"
                  className={`date-chip ${toDateStr(d) === date ? 'selected' : ''} ${disabled ? 'disabled' : ''}`}
                  disabled={disabled}
                  onClick={() => {
                    setDate(toDateStr(d))
                    setTime('')
                  }}
                >
                  <span className="date-weekday">{weekdayShort(d)}</span>
                  <span className="date-day">{d.getDate()}</span>
                  <span className="date-month">{formatDateHuman(d).split(' ')[1]?.slice(0, 3)}</span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* Шаг 3: время */}
      {service && date && slots && slots.slots.length === 0 && (
        <p className="error">На эту дату нет свободного времени.</p>
      )}
      {service && date && slots && slots.slots.length > 0 && (
        <section className="step-block">
          <h3>Выберите время</h3>
          <div className="slot-grid">
            {slots.slots.map((t) => (
              <button
                key={t}
                type="button"
                className={`slot-chip ${t === time ? 'selected' : ''}`}
                onClick={() => setTime(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Шаг 4: контакты */}
      {service && date && time && (
        <section className="step-block">
          <h3>Ваши контакты</h3>
          <form onSubmit={handleSubmit} className="booking-form">
            <label>
              Имя
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Как к вам обращаться"
                minLength={2}
              />
            </label>
            <label>
              Телефон
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+7 (___) ___-__-__"
                pattern="^\+?[0-9\s()-]{7,18}$"
              />
            </label>
            {submitError && <p className="error">{submitError}</p>}
            <button className="btn btn-lg btn-block" type="submit" disabled={busy}>
              {busy ? 'Отправляем…' : 'Подтвердить запись'}
            </button>
          </form>
        </section>
      )}
    </div>
  )
}

export default BookPage
