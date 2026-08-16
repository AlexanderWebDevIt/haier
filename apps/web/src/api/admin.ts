import api from './client'
import type { AdminBooking, BookingStatus, Service } from '../types'

export async function fetchAdminBookings(params: {
  from?: string
  to?: string
  status?: string
}): Promise<AdminBooking[]> {
  const { data } = await api.get<AdminBooking[]>('/bookings', { params })
  return data
}

export async function updateBookingStatus(
  id: number,
  status: BookingStatus,
  reason?: string,
) {
  const { data } = await api.patch(`/bookings/${id}/status`, { status, reason })
  return data
}

export async function deleteBooking(id: number) {
  const { data } = await api.delete(`/bookings/${id}`)
  return data
}

export interface ServicePayload {
  name: string
  durationMin: number
  price: string
  description?: string
  color?: string
  isActive?: boolean
  sortOrder?: number
}

export async function fetchAllServices(): Promise<Service[]> {
  const { data } = await api.get<Service[]>('/services', {
    params: { all: 'true' },
  })
  return data
}

export async function createService(payload: ServicePayload): Promise<Service> {
  const { data } = await api.post<Service>('/services', payload)
  return data
}

export async function updateService(
  id: number,
  payload: ServicePayload,
): Promise<Service> {
  const { data } = await api.patch<Service>(`/services/${id}`, payload)
  return data
}

export async function deleteService(id: number) {
  const { data } = await api.delete(`/services/${id}`)
  return data
}
