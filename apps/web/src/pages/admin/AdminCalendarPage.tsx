import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteBooking, fetchAdminBookings, updateBookingStatus } from '../../api/admin'
import type { BookingStatus } from '../../types'
import { addDays, toDateStr } from '../../utils/date'

const MONTHS_RU = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
]
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const STATUS_LABEL: Record<BookingStatus, string> = {
  PENDING: 'Ожидает',
  CONFIRMED: 'Подтверждена',
  COMPLETED: 'Выполнена',
  CANCELLED: 'Отменена',
  NO_SHOW: 'Не пришла',
}

function AdminCalendarPage() {
  const queryClient = useQueryClient()
  const today = useMemo(() => new Date(), [])
  const [cursor, setCursor] = useState(today)
  const [selected, setSelected] = useState(() => toDateStr(today))

  const from = toDateStr(new Date(cursor.getFullYear(), cursor.getMonth(), 1))
  const to = toDateStr(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0))

  const { data: bookings, isLoading } = useQuery({
    queryKey: ['admin-bookings', from, to],
    queryFn: () => fetchAdminBookings({ from, to }),
  })

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['admin-bookings'] })

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
      reason,
    }: {
      id: number
      status: BookingStatus
      reason?: string
    }) => updateBookingStatus(id, status, reason),
    onSuccess: invalidate,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteBooking(id),
    onSuccess: invalidate,
  })

  const cellList = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const offset = (first.getDay() + 6) % 7
    const start = addDays(first, -offset)
    return Array.from({ length: 42 }, (_, i) => addDays(start, i))
  }, [cursor])

  const countByDate = useMemo(() => {
    const map = new Map<string, number>()
    for (const b of bookings ?? []) {
      if (b.status === 'CANCELLED') continue
      const key = toDateStr(new Date(b.startAt))
      map.set(key, (map.get(key) ?? 0) + 1)
    }
    return map
  }, [bookings])

  const dayBookings = useMemo(
    () =>
      (bookings ?? [])
        .filter((b) => toDateStr(new Date(b.startAt)) === selected)
        .sort(
          (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime(),
        ),
    [bookings, selected],
  )

  function shiftMonth(delta: number) {
    setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1))
  }

  function handleStatus(
    id: number,
    status: BookingStatus,
    needConfirm?: string,
  ) {
    if (needConfirm && !confirm(needConfirm)) return
    let reason: string | undefined
    if (status === 'CANCELLED') {
      reason = prompt('Причина отмены:') ?? undefined
    }
    statusMutation.mutate({ id, status, reason })
  }

  return (
    <div className="container wide admin-calendar">
      <div className="calendar-layout">
        <div className="calendar-grid">
          <div className="calendar-head">
            <button className="btn btn-sm" onClick={() => shiftMonth(-1)}>←</button>
            <h2>{MONTHS_RU[cursor.getMonth()]} {cursor.getFullYear()}</h2>
            <button className="btn btn-sm" onClick={() => shiftMonth(1)}>→</button>
          </div>
          <div className="week-row">
            {WEEKDAYS.map((w) => (
              <div key={w} className="week-cell">{w}</div>
            ))}
          </div>
          <div className="day-row">
            {cellList.map((d) => {
              const ds = toDateStr(d)
              const inMonth = d.getMonth() === cursor.getMonth()
              const count = countByDate.get(ds) ?? 0
              const isSelected = ds === selected
              const isToday = ds === toDateStr(today)
              return (
                <button
                  key={ds}
                  type="button"
                  className={`day-cell ${inMonth ? '' : 'outside'} ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''} ${count > 0 ? 'has-bookings' : ''}`}
                  onClick={() => setSelected(ds)}
                >
                  <span>{d.getDate()}</span>
                  {count > 0 && <span className="day-count">{count}</span>}
                </button>
              )
            })}
          </div>
        </div>

        <section className="day-list">
          <h3>
            Записи на {selected.split('-').reverse().join('.')}
          </h3>
          {isLoading && <p>Загрузка…</p>}
          {dayBookings.length === 0 && !isLoading && (
            <p className="muted">Записей нет.</p>
          )}
          <ul className="booking-list">
            {dayBookings.map((b) => (
              <li key={b.id} className={`booking-item status-${b.status.toLowerCase()}`}>
                <div>
                  <strong>
                    {new Date(b.startAt).getHours()}:
                    {String(new Date(b.startAt).getMinutes()).padStart(2, '0')} — {b.service.name}
                  </strong>
                  <span>{b.client.name} · {b.client.phone}</span>
                  <span>
                    {b.price} ₽ · {STATUS_LABEL[b.status]}
                    {b.cancelReason && <> · <span className="muted">{b.cancelReason}</span></>}
                  </span>
                </div>
                <div className="booking-actions">
                  {b.status === 'PENDING' && (
                    <button className="btn btn-sm" onClick={() => handleStatus(b.id, 'CONFIRMED')}>
                      Подтвердить
                    </button>
                  )}
                  {b.status === 'CONFIRMED' && (
                    <button className="btn btn-sm" onClick={() => handleStatus(b.id, 'COMPLETED')}>
                      Завершить
                    </button>
                  )}
                  {(b.status === 'PENDING' || b.status === 'CONFIRMED') && (
                    <button
                      className="btn btn-sm btn-outline"
                      onClick={() => handleStatus(b.id, 'NO_SHOW', 'Отметить как «не пришла»?')}
                    >
                      Не пришла
                    </button>
                  )}
                  {(b.status === 'PENDING' || b.status === 'CONFIRMED') && (
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleStatus(b.id, 'CANCELLED', 'Отменить запись?')}
                    >
                      Отменить
                    </button>
                  )}
                  <button
                    className="btn btn-sm btn-outline"
                    onClick={() => {
                      if (confirm('Удалить запись безвозвратно?')) deleteMutation.mutate(b.id)
                    }}
                  >
                    Удалить
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

export default AdminCalendarPage
