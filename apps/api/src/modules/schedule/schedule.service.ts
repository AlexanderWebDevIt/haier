import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  WorkDayInfo,
  TimeRange,
  computeSlots,
  localDayOfWeek,
  parseTimeToMin,
} from './schedule.util';
import { UpsertWorkScheduleDto, TimeOffDto } from './dto/schedule.dto';

@Injectable()
export class ScheduleService {
  constructor(private readonly prisma: PrismaService) {}

  // ===== График работы =====

  findAllSchedules() {
    return this.prisma.workSchedule.findMany({
      orderBy: { dayOfWeek: 'asc' },
    });
  }

  async upsertSchedule(dto: UpsertWorkScheduleDto) {
    if (dto.dayOfWeek < 0 || dto.dayOfWeek > 6) {
      throw new BadRequestException('dayOfWeek должен быть от 0 до 6');
    }
    if (dto.isWorking) {
      if (!dto.startTime || !dto.endTime) {
        throw new BadRequestException(
          'Для рабочего дня укажите startTime и endTime',
        );
      }
      this.validateTimeRange(dto.startTime, dto.endTime);
    }
    return this.prisma.workSchedule.upsert({
      where: { dayOfWeek: dto.dayOfWeek },
      update: {
        startTime: dto.isWorking ? dto.startTime : null,
        endTime: dto.isWorking ? dto.endTime : null,
        breakStart: dto.breakStart ?? null,
        breakEnd: dto.breakEnd ?? null,
        isWorking: dto.isWorking,
      },
      create: {
        dayOfWeek: dto.dayOfWeek,
        startTime: dto.isWorking ? dto.startTime : null,
        endTime: dto.isWorking ? dto.endTime : null,
        breakStart: dto.breakStart ?? null,
        breakEnd: dto.breakEnd ?? null,
        isWorking: dto.isWorking,
      },
    });
  }

  // ===== Выходные =====

  findTimeOff(from?: string, to?: string) {
    return this.prisma.timeOff.findMany({
      where: {
        date: {
          ...(from ? { gte: new Date(from) } : {}),
          ...(to ? { lte: new Date(to) } : {}),
        },
      },
      orderBy: { date: 'asc' },
    });
  }

  createTimeOff(dto: TimeOffDto) {
    return this.prisma.timeOff.create({ data: dto });
  }

  async updateTimeOff(id: number, dto: TimeOffDto) {
    await this.ensureTimeOff(id);
    return this.prisma.timeOff.update({ where: { id }, data: dto });
  }

  async removeTimeOff(id: number) {
    await this.ensureTimeOff(id);
    await this.prisma.timeOff.delete({ where: { id } });
    return { success: true };
  }

  private async ensureTimeOff(id: number) {
    const exists = await this.prisma.timeOff.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException(`Выходной ${id} не найден`);
  }

  // ===== Свободные слоты =====

  async getAvailableSlots(dateStr: string, serviceId: number) {
    const service = await this.prisma.service.findUnique({
      where: { id: serviceId },
    });
    if (!service || !service.isActive) {
      throw new NotFoundException('Услуга не найдена');
    }

    const date = this.parseDate(dateStr);
    const workDay = await this.buildWorkDay(date);
    if (!workDay.startMin || !workDay.endMin) {
      return { date: dateStr, serviceId, slots: [] };
    }

    const busy = await this.getBusyRanges(date);

    const slots = computeSlots({
      workDay,
      durationMin: service.durationMin,
      busyRanges: busy,
    });

    return { date: dateStr, serviceId, slots };
  }

  /** Сводка по диапазону дат: какие даты и сколько слотов свободно. */
  async getAvailableRange(fromStr: string, toStr: string, serviceId: number) {
    const service = await this.prisma.service.findUnique({
      where: { id: serviceId },
    });
    if (!service || !service.isActive) {
      throw new NotFoundException('Услуга не найдена');
    }

    const from = this.parseDate(fromStr);
    const to = this.parseDate(toStr);
    if (from > to) {
      throw new BadRequestException('from не может быть позже to');
    }
    const days = Math.min(
      Math.floor((to.getTime() - from.getTime()) / 86400000) + 1,
      62,
    );

    const result: { date: string; slots: number; available: boolean }[] = [];
    for (let i = 0; i < days; i++) {
      const date = new Date(from);
      date.setDate(from.getDate() + i);
      const dateStr = this.formatDate(date);

      const workDay = await this.buildWorkDay(date);
      if (!workDay.startMin || !workDay.endMin) {
        result.push({ date: dateStr, slots: 0, available: false });
        continue;
      }

      const busy = await this.getBusyRanges(date);
      const slots = computeSlots({
        workDay,
        durationMin: service.durationMin,
        busyRanges: busy,
      });

      result.push({
        date: dateStr,
        slots: slots.length,
        available: slots.length > 0,
      });
    }

    return { serviceId, days: result };
  }

  async buildWorkDay(date: Date): Promise<WorkDayInfo> {
    const schedule = await this.prisma.workSchedule.findUnique({
      where: { dayOfWeek: localDayOfWeek(date) },
    });

    const off = await this.prisma.timeOff.findUnique({
      where: { date },
    });

    if (!schedule || !schedule.isWorking) return emptyWorkDay();
    if (off?.allDay) return emptyWorkDay();

    const startMin = schedule.startTime
      ? parseTimeToMin(schedule.startTime)
      : null;
    const endMin = schedule.endTime ? parseTimeToMin(schedule.endTime) : null;
    const breakStartMin = schedule.breakStart
      ? parseTimeToMin(schedule.breakStart)
      : null;
    const breakEndMin = schedule.breakEnd
      ? parseTimeToMin(schedule.breakEnd)
      : null;

    return { startMin, endMin, breakStartMin, breakEndMin };
  }

  async getBusyRanges(
    date: Date,
    tx?: Prisma.TransactionClient,
    excludeBookingId?: number,
  ): Promise<TimeRange[]> {
    const db = tx ?? this.prisma;
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const [bookings, partialOffs] = await Promise.all([
      db.booking.findMany({
        where: {
          startAt: { gte: dayStart, lt: dayEnd },
          status: { not: 'CANCELLED' },
          ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
        },
      }),
      db.timeOff.findMany({
        where: {
          date,
          allDay: false,
          startTime: { not: null },
          endTime: { not: null },
        },
      }),
    ]);

    const ranges: TimeRange[] = [];

    for (const b of bookings) {
      ranges.push({
        startMin:
          b.startAt.getHours() * 60 +
          b.startAt.getMinutes() +
          (b.startAt.getSeconds() > 0 ? 1 : 0),
        endMin:
          b.endAt.getHours() * 60 +
          b.endAt.getMinutes() +
          (b.endAt.getSeconds() > 0 ? 1 : 0),
      });
    }

    for (const off of partialOffs) {
      if (!off.startTime || !off.endTime) continue;
      const s = parseTimeToMin(off.startTime);
      const e = parseTimeToMin(off.endTime);
      if (e > s) ranges.push({ startMin: s, endMin: e });
    }

    return ranges.sort((a, b) => a.startMin - b.startMin);
  }

  private validateTimeRange(start: string, end: string) {
    if (parseTimeToMin(end) <= parseTimeToMin(start)) {
      throw new BadRequestException('endTime должен быть позже startTime');
    }
  }

  private parseDate(dateStr: string): Date {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
    if (!m)
      throw new BadRequestException('Дата должна быть в формате YYYY-MM-DD');
    const date = new Date(
      Number(m[1]),
      Number(m[2]) - 1,
      Number(m[3]),
      0,
      0,
      0,
      0,
    );
    if (isNaN(date.getTime())) {
      throw new BadRequestException('Некорректная дата');
    }
    return date;
  }

  private formatDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

function emptyWorkDay(): WorkDayInfo {
  return {
    startMin: null,
    endMin: null,
    breakStartMin: null,
    breakEndMin: null,
  };
}
