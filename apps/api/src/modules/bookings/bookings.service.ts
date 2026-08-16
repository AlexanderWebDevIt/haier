import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ScheduleService } from '../schedule/schedule.service';
import { isSlotAllowed, rangesOverlap } from '../schedule/schedule.util';
import {
  CancelBookingDto,
  CreateBookingDto,
  RescheduleBookingDto,
  UpdateBookingStatusDto,
} from './dto/booking.dto';

const BOOKING_LOCK_KEY = 420001;

export interface BookingResult {
  id: number;
  clientName: string;
  clientPhone: string;
  serviceId: number;
  serviceName: string;
  startAt: Date;
  endAt: Date;
  price: string;
  status: string;
}

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scheduleService: ScheduleService,
  ) {}

  // ===== Создание записи (клиент) =====
  async create(dto: CreateBookingDto): Promise<BookingResult> {
    const service = await this.prisma.service.findUnique({
      where: { id: dto.serviceId },
    });
    if (!service || !service.isActive) {
      throw new NotFoundException('Услуга не найдена');
    }

    const startAt = this.parseSlot(dto.date, dto.time);
    const endAt = new Date(startAt.getTime() + service.durationMin * 60000);

    if (startAt.getTime() < Date.now() - 5 * 60 * 1000) {
      throw new BadRequestException('Нельзя записаться на прошедшее время');
    }

    await this.assertSlotFree(startAt, endAt);

    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOKING_LOCK_KEY})`;

      // Повторная проверка внутри блокировки — защита от гонок.
      await this.assertSlotFree(startAt, endAt, tx);

      const client = await tx.client.upsert({
        where: { phone: dto.phone.trim() },
        update: { name: dto.name.trim() },
        create: {
          name: dto.name.trim(),
          phone: dto.phone.trim(),
        },
      });

      const booking = await tx.booking.create({
        data: {
          clientId: client.id,
          serviceId: service.id,
          startAt,
          endAt,
          status: 'PENDING',
          price: service.price,
          durationMin: service.durationMin,
          notes: dto.notes ?? null,
        },
        include: { client: true, service: true },
      });

      return this.toResult(booking);
    });
  }

  // ===== Поиск по телефону =====
  async findByPhone(phone: string) {
    const client = await this.prisma.client.findUnique({
      where: { phone: phone.trim() },
    });
    if (!client) return [];

    const bookings = await this.prisma.booking.findMany({
      where: { clientId: client.id },
      include: { client: true, service: true },
      orderBy: { startAt: 'desc' },
    });
    return bookings.map((b) => this.toResult(b));
  }

  // ===== Отмена =====
  async cancel(id: number, dto: CancelBookingDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: { client: true },
    });
    if (!booking) throw new NotFoundException('Запись не найдена');
    if (booking.client.phone.trim() !== dto.phone.trim()) {
      throw new BadRequestException('Телефон не совпадает с записью');
    }
    if (booking.status === 'CANCELLED') {
      throw new BadRequestException('Запись уже отменена');
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status: 'CANCELLED', cancelReason: dto.reason ?? 'Отменено клиентом' },
      include: { client: true, service: true },
    });
  }

  // ===== Перенос =====
  async reschedule(id: number, dto: RescheduleBookingDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: { client: true, service: true },
    });
    if (!booking) throw new NotFoundException('Запись не найдена');
    if (booking.client.phone.trim() !== dto.phone.trim()) {
      throw new BadRequestException('Телефон не совпадает с записью');
    }
    if (booking.status === 'CANCELLED') {
      throw new BadRequestException('Нельзя перенести отменённую запись');
    }

    const durationMin = booking.service.durationMin;
    const newStart = this.parseSlot(dto.date, dto.time);
    const newEnd = new Date(newStart.getTime() + durationMin * 60000);

    if (newStart.getTime() < Date.now() - 5 * 60 * 1000) {
      throw new BadRequestException('Нельзя перенести на прошедшее время');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOKING_LOCK_KEY})`;
      await this.assertSlotFree(newStart, newEnd, tx, id);
      return tx.booking.update({
        where: { id },
        data: { startAt: newStart, endAt: newEnd, status: 'PENDING' },
        include: { client: true, service: true },
      });
    });
  }

  // ===== Админ: список, статус =====
  findAll(query: { from?: string; to?: string; status?: string }) {
    const fromDate = query.from
      ? new Date(`${query.from}T00:00:00`)
      : undefined;
    const toDate = query.to ? new Date(`${query.to}T23:59:59`) : undefined;

    return this.prisma.booking.findMany({
      where: {
        startAt: {
          ...(fromDate ? { gte: fromDate } : {}),
          ...(toDate ? { lte: toDate } : {}),
        },
        ...(query.status ? { status: query.status as BookingStatus } : {}),
      },
      include: { client: true, service: true },
      orderBy: { startAt: 'asc' },
    });
  }

  async updateStatus(id: number, dto: UpdateBookingStatusDto) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new NotFoundException('Запись не найдена');
    return this.prisma.booking.update({
      where: { id },
      data: {
        status: dto.status,
        cancelReason:
          dto.status === 'CANCELLED'
            ? dto.reason ?? booking.cancelReason ?? 'Отменено администратором'
            : booking.cancelReason,
      },
      include: { client: true, service: true },
    });
  }

  async remove(id: number) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new NotFoundException('Запись не найдена');
    await this.prisma.booking.delete({ where: { id } });
    return { success: true };
  }

  // ===== Вспомогательное =====

  private async assertSlotFree(
    startAt: Date,
    endAt: Date,
    tx?: Prisma.TransactionClient,
    excludeBookingId?: number,
  ) {
    const date = new Date(startAt);
    date.setHours(0, 0, 0, 0);

    const workDay = await this.scheduleService.buildWorkDay(date);
    const startMin =
      startAt.getHours() * 60 +
      startAt.getMinutes() +
      startAt.getSeconds() / 60;
    const endMin =
      endAt.getHours() * 60 + endAt.getMinutes() + endAt.getSeconds() / 60;

    if (!isSlotAllowed(startMin, endMin, workDay)) {
      throw new ConflictException('Время вне рабочего графика мастера');
    }

    const busyRanges = await this.scheduleService.getBusyRanges(
      date,
      tx,
      excludeBookingId,
    );
    const hasOverlap = busyRanges.some((b) =>
      rangesOverlap(startMin, endMin, b.startMin, b.endMin),
    );
    if (hasOverlap) {
      throw new ConflictException('Это время уже занято');
    }
  }

  private parseSlot(dateStr: string, time: string): Date {
    const [y, mo, d] = dateStr.split('-').map(Number);
    const [h, mi] = time.split(':').map(Number);
    const date = new Date(y, mo - 1, d, h, mi, 0, 0);
    if (isNaN(date.getTime())) {
      throw new BadRequestException('Некорректные дата или время');
    }
    return date;
  }

  private toResult(b: {
    id: number;
    startAt: Date;
    endAt: Date;
    price: { toString(): string };
    status: string;
    notes?: string | null;
    client: { name: string; phone: string };
    service: { id: number; name: string };
  }): BookingResult {
    return {
      id: b.id,
      clientName: b.client.name,
      clientPhone: b.client.phone,
      serviceId: b.service.id,
      serviceName: b.service.name,
      startAt: b.startAt,
      endAt: b.endAt,
      price: b.price.toString(),
      status: b.status,
    };
  }
}
