import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createService,
  deleteService,
  fetchAllServices,
  updateService,
  type ServicePayload,
} from '../../api/admin'
import type { Service } from '../../types'

const EMPTY: ServicePayload = {
  name: '',
  durationMin: 60,
  price: '',
  description: '',
  color: '#7c6fde',
  isActive: true,
  sortOrder: 0,
}

function AdminServicesPage() {
  const queryClient = useQueryClient()
  const { data: services, isLoading } = useQuery({
    queryKey: ['admin-services'],
    queryFn: fetchAllServices,
  })

  const [editing, setEditing] = useState<Service | null>(null)
  const [form, setForm] = useState<ServicePayload>(EMPTY)
  const [error, setError] = useState('')

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin-services'] })

  const saveMutation = useMutation({
    mutationFn: (payload: ServicePayload) =>
      editing ? updateService(editing.id, payload) : createService(payload),
    onSuccess: () => {
      invalidate()
      setForm(EMPTY)
      setEditing(null)
    },
    onError: (e) =>
      setError((e as { response?: { data?: { message?: string[] } } }).response?.data?.message?.join(', ') ?? 'Ошибка сохранения'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteService(id),
    onSuccess: invalidate,
  })

  function startEdit(s: Service) {
    setEditing(s)
    setForm({
      name: s.name,
      durationMin: s.durationMin,
      price: s.price,
      description: s.description ?? '',
      color: s.color,
      isActive: s.isActive,
      sortOrder: s.sortOrder,
    })
    setError('')
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    saveMutation.mutate({
      ...form,
      name: form.name.trim(),
      price: form.price.trim(),
    })
  }

  return (
    <div className="container wide">
      <h2>Услуги и цены</h2>

      <form className="card-form" onSubmit={handleSubmit}>
        <h3>{editing ? `Редактирование: ${editing.name}` : 'Новая услуга'}</h3>
        <div className="form-grid">
          <label>
            Название
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label>
            Длительность (мин)
            <input
              required
              type="number"
              min={15}
              step={15}
              value={form.durationMin}
              onChange={(e) =>
                setForm({ ...form, durationMin: Number(e.target.value) })
              }
            />
          </label>
          <label>
            Цена (₽)
            <input
              required
              type="number"
              min={0}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </label>
          <label>
            Сортировка
            <input
              type="number"
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
            />
          </label>
          <label>
            Цвет (бейдж/запись)
            <input
              type="color"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
            />
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Показывать на сайте
          </label>
          <label className="form-grid-full">
            Описание
            <input
              value={form.description ?? ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
        </div>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button className="btn" type="submit" disabled={saveMutation.isPending}>
            {editing ? 'Сохранить' : 'Добавить'}
          </button>
          {editing && (
            <button
              className="btn btn-outline"
              type="button"
              onClick={() => {
                setEditing(null)
                setForm(EMPTY)
              }}
            >
              Отмена
            </button>
          )}
        </div>
      </form>

      {isLoading && <p>Загрузка…</p>}
      <ul className="service-list">
        {services?.map((s) => (
          <li key={s.id} className={`service-item ${s.isActive ? '' : 'inactive'}`}>
            <div>
              <span className="service-name">{s.name}</span>
              <span className="service-duration">
                {s.durationMin} мин · {s.price} ₽ {!s.isActive && '· скрыта'}
              </span>
            </div>
            <div className="booking-actions">
              <button className="btn btn-sm" onClick={() => startEdit(s)}>
                Изменить
              </button>
              <button
                className="btn btn-sm btn-danger"
                onClick={() => {
                  if (confirm(`Удалить услугу «${s.name}»?`)) deleteMutation.mutate(s.id)
                }}
              >
                Удалить
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default AdminServicesPage
