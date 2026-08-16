import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchWorks } from '../api/works'
import type { Work } from '../types'

function WorksPage() {
  const { data: works, isLoading, isError } = useQuery({
    queryKey: ['works'],
    queryFn: () => fetchWorks(),
  })

  const [category, setCategory] = useState<string>('')
  const [lightbox, setLightbox] = useState<Work | null>(null)
  const [hovered, setHovered] = useState<Work | null>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const lightboxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!lightbox) return
    const el = lightboxRef.current
    el?.requestFullscreen?.().catch(() => {})
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) setLightbox(null)
    }
    document.addEventListener('fullscreenchange', onFullscreenChange)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      window.removeEventListener('keydown', onKey)
    }
  }, [lightbox])

  const categories = useMemo(() => {
    const set = new Set<string>()
    for (const w of works ?? []) {
      if (w.category) set.add(w.category)
    }
    return ['', ...Array.from(set)]
  }, [works])

  const visible = useMemo(
    () => (works ?? []).filter((w) => !category || w.category === category),
    [works, category],
  )

  function scrollByStep(dir: 1 | -1) {
    const track = trackRef.current
    if (!track || track.children.length === 0) return
    const item = track.children[0] as HTMLElement
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0
    track.scrollBy({ left: dir * (item.offsetWidth + gap), behavior: 'smooth' })
  }

  return (
    <div className="container wide">
      <h2>Мои работы</h2>
      <p className="muted">
        Наведите на фото, чтобы рассмотреть, кликните — откроется на весь экран.
      </p>

      {categories.length > 1 && (
        <div className="filter-row">
          <button
            className={`filter-chip ${category === '' ? 'selected' : ''}`}
            onClick={() => setCategory('')}
          >
            Все
          </button>
          {categories.slice(1).map((c) => (
            <button
              key={c}
              className={`filter-chip ${category === c ? 'selected' : ''}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {isLoading && <p>Загрузка…</p>}
      {isError && <p className="error">Не удалось загрузить галерею.</p>}
      {!isLoading && !isError && visible.length === 0 && (
        <p className="muted">Фотографии появятся скоро.</p>
      )}

      {visible.length > 0 && (
        <div className="carousel">
          <button
            className="carousel-arrow prev"
            type="button"
            aria-label="Назад"
            onClick={() => scrollByStep(-1)}
          >
            ←
          </button>
          <div className="carousel-track" ref={trackRef}>
            {visible.map((w) => (
              <figure
                key={w.id}
                className={`carousel-item ${w.imageUrl ? '' : 'no-image'}`}
                onClick={() => w.imageUrl && setLightbox(w)}
                onMouseEnter={() => w.imageUrl && setHovered(w)}
                onMouseLeave={() => setHovered((h) => (h?.id === w.id ? null : h))}
              >
                {w.imageUrl ? (
                  <img src={w.imageUrl} alt={w.title} loading="lazy" draggable={false} />
                ) : (
                  <div className="gallery-empty">Без фото</div>
                )}
                <figcaption>
                  {w.title}
                  {w.category && <em>{w.category}</em>}
                </figcaption>
              </figure>
            ))}
          </div>
          <button
            className="carousel-arrow next"
            type="button"
            aria-label="Вперёд"
            onClick={() => scrollByStep(1)}
          >
            →
          </button>
        </div>
      )}

      {hovered?.imageUrl && (
        <div className="hover-preview">
          <img src={hovered.imageUrl} alt={hovered.title} />
          <figcaption>
            {hovered.title}
            {hovered.category && <em> · {hovered.category}</em>}
          </figcaption>
        </div>
      )}

      {lightbox?.imageUrl && (
        <div className="lightbox" ref={lightboxRef} onClick={() => setLightbox(null)}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={lightbox.imageUrl} alt={lightbox.title} />
            <figcaption>
              {lightbox.title}
              {lightbox.category && <> · {lightbox.category}</>}
            </figcaption>
            <button className="lightbox-close" onClick={() => setLightbox(null)}>
              ✕
            </button>
          </figure>
        </div>
      )}
    </div>
  )
}

export default WorksPage
