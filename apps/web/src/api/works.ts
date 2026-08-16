import api from './client'
import type { Work } from '../types'

export interface WorkPayload {
  title: string
  category?: string
  sortOrder?: number
  isActive?: boolean
}

export async function fetchWorks(includeInactive = false): Promise<Work[]> {
  const { data } = await api.get<Work[]>('/works', {
    params: includeInactive ? { all: 'true' } : {},
  })
  return data
}

export async function createWork(payload: WorkPayload): Promise<Work> {
  const { data } = await api.post<Work>('/works', payload)
  return data
}

export async function updateWork(
  id: number,
  payload: Partial<WorkPayload>,
): Promise<Work> {
  const { data } = await api.patch<Work>(`/works/${id}`, payload)
  return data
}

export async function deleteWork(id: number) {
  const { data } = await api.delete(`/works/${id}`)
  return data
}

export async function uploadWorkImage(id: number, file: File): Promise<Work> {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post<Work>(`/works/${id}/image`, form)
  return data
}

export async function deleteWorkImage(id: number): Promise<Work> {
  const { data } = await api.delete<Work>(`/works/${id}/image`)
  return data
}
