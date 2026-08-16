import api from './client'
import type {
  AvailableRange,
  AvailableSlots,
  BookingResult,
  Service,
} from '../types'

export async function fetchServices(): Promise<Service[]> {
  const { data } = await api.get<Service[]>('/services')
  return data
}

export async function fetchAvailableSlots(
  date: string,
  serviceId: number,
): Promise<AvailableSlots> {
  const { data } = await api.get<AvailableSlots>('/schedule/available', {
    params: { date, serviceId },
  })
  return data
}

export async function fetchAvailableRange(
  from: string,
  to: string,
  serviceId: number,
): Promise<AvailableRange> {
  const { data } = await api.get<AvailableRange>('/schedule/available-range', {
    params: { from, to, serviceId },
  })
  return data
}

export interface CreateBookingPayload {
  name: string
  phone: string
  serviceId: number
  date: string
  time: string
  notes?: string
}

export async function createBooking(
  payload: CreateBookingPayload,
): Promise<BookingResult> {
  const { data } = await api.post<BookingResult>('/bookings', payload)
  return data
}

export async function lookupBookings(phone: string): Promise<BookingResult[]> {
  const { data } = await api.get<BookingResult[]>('/bookings/lookup', {
    params: { phone },
  })
  return data
}

export async function cancelBooking(id: number, phone: string) {
  const { data } = await api.post(`/bookings/${id}/cancel`, { phone })
  return data
}

export interface ReschedulePayload {
  phone: string
  date: string
  time: string
}

export async function rescheduleBooking(id: number, payload: ReschedulePayload) {
  const { data } = await api.post(`/bookings/${id}/reschedule`, payload)
  return data
}
