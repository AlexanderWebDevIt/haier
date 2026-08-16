import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createWork, deleteWork, deleteWorkImage, fetchWorks, updateWork, uploadWorkImage } from '../../api/works'
import type { WorkPayload } from '../../api/works'

function AdminWorksPage() {
  const queryClient = useQueryClient()
  const { data: works, isLoading } = useQuery({
    queryKey: ['admin-works'],
    queryFn: () => fetchWorks(true),
  })

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [error, setError] = useState('')
  const fileRefs = useRef(new Map<number, HTMLInputElement>())

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['admin-works'] })

  const createMutation = useMutation({
    mutationFn: () =>
      createWork({ title: title.trim(), category: category.trim() || undefined }),
    onSuccess: () => {
      setTitle('')
      setCategory('')
      invalidate()
    },
    onError: (e) =>
      setError(
        (e as { response?: { data?: { message?: string[] } } }).response?.data
          ?.message?.join(', ') ?? 'Ошибка добавления',
      ),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: Partial<WorkPayload> }) =>
      updateWork(id, patch),
    onSuccess: invalidate,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteWork(id),
    onSuccess: invalidate,
  })

  const uploadMutation = useMutation({
    mutationFn: ({ id, file }: { id: number; file: File }) =>
      uploadWorkImage(id, file),
    onSuccess: invalidate,
    onError: (e) =>
      setError(
        (e as { response?: { data?: { message?: string[] | string } } }).response
          ?.data?.message?.toString() ?? 'Ошибка загрузки файла',
      ),
  })

  function onFileSelected(id: number, file: File | undefined) {
    if (!file) return
    setError('')
    uploadMutation.mutate({ id, file })
  }

  return (
    <div className="container wide">
      <h2>Галерея «Мои работы»</h2>

      <form
        className="card-form"
        onSubmit={(e) => {
          e.preventDefault()
          setError('')
          createMutation.mutate()
        }}
      >
        <h3>Добавить работу</h3>
        <div className="form-grid">
          <label>
            Название
            <input
              required
              minLength={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Каре + омбре"
            />
          </label>
          <label>
            Категория
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Например: Стрижки"
            />
          </label>
        </div>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button className="btn" type="submit" disabled={createMutation.isPending}>
            Добавить
          </button>
        </div>
        <p className="muted">
          Фото можно загрузить после создания записи — в карточке ниже.
        </p>
      </form>

      {isLoading && <p>Загрузка…</p>}

      <div className="admin-gallery">
        {works?.map((w) => (
          <div key={w.id} className={`admin-work-card ${w.isActive ? '' : 'inactive'}`}>
            <div className="admin-work-img">
              {w.imageUrl ? (
                <img src={w.imageUrl} alt={w.title} />
              ) : (
                <span className="gallery-empty">Нет фото</span>
              )}
            </div>
            <div className="admin-work-body">
              <input
                value={w.title}
                onChange={(e) =>
                  updateMutation.mutate({ id: w.id, patch: { title: e.target.value } })
                }
              />
              <input
                value={w.category ?? ''}
                placeholder="Категория"
                onChange={(e) =>
                  updateMutation.mutate({ id: w.id, patch: { category: e.target.value } })
                }
              />
              <div className="booking-actions">
                <input
                  ref={(el) => {
                    if (el) fileRefs.current.set(w.id, el)
                    else fileRefs.current.delete(w.id)
                  }}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  hidden
                  onChange={(e) => {
                    onFileSelected(w.id, e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
                <button
                  className="btn btn-sm"
                  onClick={() => fileRefs.current.get(w.id)?.click()}
                  disabled={uploadMutation.isPending}
                >
                  {w.imageUrl ? 'Заменить фото' : 'Загрузить фото'}
                </button>
                {w.imageUrl && (
                  <button
                    className="btn btn-sm btn-outline"
                    onClick={() => {
                      if (confirm('Удалить фото?')) deleteWorkImage(w.id)
                    }}
                  >
                    Убрать фото
                  </button>
                )}
                <button
                  className="btn btn-sm btn-outline"
                  onClick={() =>
                    updateMutation.mutate({ id: w.id, patch: { isActive: !w.isActive } })
                  }
                >
                  {w.isActive ? 'Скрыть' : 'Показать'}
                </button>
                <button
                  className="btn btn-sm btn-danger"
                  onClick={() => {
                    if (confirm(`Удалить «${w.title}»?`)) deleteMutation.mutate(w.id)
                  }}
                >
                  Удалить
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default AdminWorksPage
