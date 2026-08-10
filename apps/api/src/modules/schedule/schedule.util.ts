export interface WorkDayInfo {
  startMin: number | null;
  endMin: number | null;
  breakStartMin: number | null;
  breakEndMin: number | null;
}

export interface TimeRange {
  startMin: number;
  endMin: number;
}

export interface SlotOptions {
  workDay: WorkDayInfo;
  durationMin: number;
  stepMin?: number;
  busyRanges?: TimeRange[];
}

export const SLOT_STEP_MIN = 30;

export function parseTimeToMin(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** День недели 0=Пн ... 6=Вс для локальной даты. */
export function localDayOfWeek(date: Date): number {
  return (date.getDay() + 6) % 7;
}

/**
 * Свободные слоты в рабочий день.
 * Слоты шагают от начала рабочего дня, не пересекают перерыв и занятые интервалы.
 */
export function computeSlots(options: SlotOptions): string[] {
  const { workDay, durationMin, busyRanges = [] } = options;
  const stepMin = options.stepMin ?? SLOT_STEP_MIN;

  if (!workDay.startMin || !workDay.endMin) return [];
  if (workDay.endMin - workDay.startMin < durationMin) return [];

  const slots: string[] = [];
  const dayStart = workDay.startMin;
  const dayEnd = workDay.endMin;

  for (let start = dayStart; start + durationMin <= dayEnd; start += stepMin) {
    const end = start + durationMin;

    if (overlapsBreak(start, end, workDay)) continue;
    if (busyRanges.some((b) => rangesOverlap(start, end, b.startMin, b.endMin)))
      continue;

    slots.push(minutesToTime(start));
  }

  return slots;
}

export function overlapsBreak(
  startMin: number,
  endMin: number,
  workDay: WorkDayInfo,
): boolean {
  const { breakStartMin, breakEndMin } = workDay;
  if (breakStartMin == null || breakEndMin == null) return false;
  return rangesOverlap(startMin, endMin, breakStartMin, breakEndMin);
}

export function rangesOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** Проверка, что интервал целиком в рабочем дне и не пересекает перерыв. */
export function isSlotAllowed(
  startMin: number,
  endMin: number,
  workDay: WorkDayInfo,
): boolean {
  if (!workDay.startMin || !workDay.endMin) return false;
  if (startMin < workDay.startMin || endMin > workDay.endMin) return false;
  return !overlapsBreak(startMin, endMin, workDay);
}
