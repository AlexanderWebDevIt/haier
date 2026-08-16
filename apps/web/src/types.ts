export interface Service {
  id: number
  name: string
  durationMin: number
  price: string
  description: string | null
  color: string
  isActive: boolean
  sortOrder: number
}

export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW'

export interface BookingResult {
  id: number
  clientName: string
  clientPhone: string
  serviceId: number
  serviceName: string
  startAt: string
  endAt: string
  price: string
  status: BookingStatus
}

export interface AdminBooking {
  id: number
  clientId: number
  serviceId: number
  startAt: string
  endAt: string
  status: BookingStatus
  price: string
  durationMin: number
  notes: string | null
  cancelReason: string | null
  client: { id: number; name: string; phone: string }
  service: Service
}

export interface AvailableSlots {
  date: string
  serviceId: number
  slots: string[]
}

export interface DayAvailability {
  date: string
  slots: number
  available: boolean
}

export interface AvailableRange {
  serviceId: number
  days: DayAvailability[]
}

export interface Work {
  id: number
  title: string
  category: string | null
  imageUrl: string | null
  sortOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}
