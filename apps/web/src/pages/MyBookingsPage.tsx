import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  cancelBooking,
  fetchAvailableRange,
  fetchAvailableSlots,
  lookupBookings,
  rescheduleBooking,
} from '../api/public'
import type { BookingResult } from '../types'
import { addDays, formatDateTime, toDateStr } from '../utils/date'

function MyBookingsPage() {
  const [phone, setPhone] = useState('')
  const [searched, setSearched] = useState('')
  const [rescheduling, setRescheduling] = useState<BookingResult | null>(null)
  const [newDate, setNewDate] = useState('')
  const [newTime, setNewTime] = useState('')
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  const { data: bookings, refetch, isLoading } = useQuery({
    queryKey: ['lookup', searched],
    queryFn: () => lookupBookings(searched),
    enabled: searched.length > 0,
  })

  const from = toDateStr(new Date())
  const to = toDateStr(addDays(new Date(), 21))

  const { data: range } = useQuery({
    queryKey: ['available-range', from, to, rescheduling?.serviceId],
    queryFn: () => fetchAvailableRange(from, to, rescheduling?.serviceId ?? 0),
    enabled: !!rescheduling,
  })

  const { data: slots } = useQuery({
    queryKey: ['available', newDate, rescheduling?.serviceId],
    queryFn: () => fetchAvailableSlots(newDate, rescheduling?.serviceId ?? 0),
    enabled: !!rescheduling && !!newDate,
  })

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    setSearched(phone.trim())
    setMsg('')
  }

  async function handleCancel(b: BookingResult) {
    if (!confirm(`Отменить запись ${b.serviceName} на ${formatDateTime(b.startAt)}?`)) return
    setError('')
    setMsg('')
    try {
      await cancelBooking(b.id, b.clientPhone)
      setMsg('Запись отменена.')
      refetch()
    } catch (err) {
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message ?? 'Ошибка отмены')
    }
  }

  async function handleReschedule() {
    if (!rescheduling || !newDate || !newTime) return
    setError('')
    setMsg('')
    try {
      await rescheduleBooking(rescheduling.id, {
        phone: rescheduling.clientPhone,
        date: newDate,
        time: newTime,
      })
      setMsg('Запись перенесена.')
      setRescheduling(null)
      setNewDate('')
      setNewTime('')
      refetch()
    } catch (err) {
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message ?? 'Ошибка переноса')
    }
  }

  return (
    <div className="container narrow">
      <h2>Мои записи</h2>
      <form onSubmit={handleSearch} className="booking-form inline">
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Введите ваш телефон"
          pattern="^\+?[0-9\s()-]{7,18}$"
          required
        />
        <button className="btn" type="submit">
          Найти
        </button>
      </form>

      {msg && <p className="success">{msg}</p>}
      {error && <p className="error">{error}</p>}

      {isLoading && <p>Загрузка…</p>}

      {bookings && bookings.length === 0 && (
        <p className="muted">По этому номеру записей не найдено.</p>
      )}

      <ul className="booking-list">
        {bookings?.map((b) => (
          <li key={b.id} className={`booking-item status-${b.status.toLowerCase()}`}>
            <div>
              <strong>{b.serviceName}</strong>
              <span className="muted">{formatDateTime(b.startAt)}</span>
              <span>
                {b.price} ₽ · {b.status.toLowerCase()}
              </span>
            </div>
            {b.status !== 'CANCELLED' && new Date(b.startAt) > new Date() && (
              <div className="booking-actions">
                {rescheduling?.id !== b.id ? (
                  <>
                    <button className="btn btn-sm btn-outline" onClick={() => { setRescheduling(b); setNewDate(''); setNewTime('') }}>
                      Перенести
                    </button>
                    <button className="btn btn-sm btn-danger" onClick={() => handleCancel(b)}>
                      Отменить
                    </button>
                  </>
                ) : (
                  <button className="btn btn-sm btn-outline" onClick={() => setRescheduling(null)}>
                    Закрыть
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>

      {rescheduling && (
        <section className="step-block">
          <h3>Новая дата</h3>
          <div className="date-strip">
            {Array.from({ length: 21 }, (_, i) => addDays(new Date(), i)).map((d) => {
              const ds = toDateStr(d)
              const info = range?.days?.find((x) => x.date === ds)
              return (
                <button
                  key={ds}
                  type="button"
                  disabled={!info?.available}
                  className={`date-chip ${ds === newDate ? 'selected' : ''} ${!info?.available ? 'disabled' : ''}`}
                  onClick={() => { setNewDate(ds); setNewTime('') }}
                >
                  <span className="date-weekday">
                    {['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][d.getDay()]}
                  </span>
                  <span className="date-day">{d.getDate()}</span>
                </button>
              )
            })}
          </div>
          {newDate && slots && slots.slots.length > 0 && (
            <>
              <h3>Новое время</h3>
              <div className="slot-grid">
                {slots.slots.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`slot-chip ${t === newTime ? 'selected' : ''}`}
                    onClick={() => setNewTime(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <button className="btn" onClick={handleReschedule} disabled={!newTime}>
                Подтвердить перенос
              </button>
            </>
          )}
        </section>
      )}
    </div>
  )
}

export default MyBookingsPage
