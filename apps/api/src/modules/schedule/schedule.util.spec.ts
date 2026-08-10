import {
  computeSlots,
  isSlotAllowed,
  localDayOfWeek,
  minutesToTime,
  overlapsBreak,
  parseTimeToMin,
  rangesOverlap,
} from './schedule.util';

describe('schedule.util', () => {
  describe('parseTimeToMin', () => {
    it('converts HH:mm to minutes', () => {
      expect(parseTimeToMin('09:00')).toBe(540);
      expect(parseTimeToMin('18:30')).toBe(1110);
      expect(parseTimeToMin('00:05')).toBe(5);
    });
  });

  describe('minutesToTime', () => {
    it('converts minutes to HH:mm', () => {
      expect(minutesToTime(540)).toBe('09:00');
      expect(minutesToTime(1110)).toBe('18:30');
    });
  });

  describe('localDayOfWeek', () => {
    it('maps Sunday (0) to 6', () => {
      expect(localDayOfWeek(new Date(2026, 7, 9))).toBe(6); // вс
    });
    it('maps Monday to 0', () => {
      expect(localDayOfWeek(new Date(2026, 7, 10))).toBe(0); // пн
    });
  });

  describe('rangesOverlap', () => {
    it('returns true for overlapping ranges', () => {
      expect(rangesOverlap(540, 600, 550, 610)).toBe(true);
      expect(rangesOverlap(540, 600, 590, 660)).toBe(true);
      expect(rangesOverlap(540, 600, 540, 600)).toBe(true);
    });
    it('returns false for non-overlapping ranges', () => {
      expect(rangesOverlap(540, 600, 600, 660)).toBe(false); // касание
      expect(rangesOverlap(540, 600, 610, 660)).toBe(false);
    });
  });

  describe('overlapsBreak', () => {
    const workDay = {
      startMin: 540,
      endMin: 1080,
      breakStartMin: 780,
      breakEndMin: 840,
    };

    it('detects slot inside break', () => {
      expect(overlapsBreak(780, 840, workDay)).toBe(true);
    });
    it('detects slot overlapping break edge', () => {
      expect(overlapsBreak(750, 810, workDay)).toBe(true);
    });
    it('allows slot ending at break start', () => {
      expect(overlapsBreak(720, 780, workDay)).toBe(false);
    });
    it('allows slot starting at break end', () => {
      expect(overlapsBreak(840, 900, workDay)).toBe(false);
    });
  });

  describe('isSlotAllowed', () => {
    const workDay = {
      startMin: 540,
      endMin: 1080,
      breakStartMin: null,
      breakEndMin: null,
    };

    it('allows slot within working hours', () => {
      expect(isSlotAllowed(540, 600, workDay)).toBe(true);
    });
    it('rejects slot before start', () => {
      expect(isSlotAllowed(520, 580, workDay)).toBe(false);
    });
    it('rejects slot after end', () => {
      expect(isSlotAllowed(1020, 1090, workDay)).toBe(false);
    });
  });

  describe('computeSlots', () => {
    it('returns empty for non-working day', () => {
      const slots = computeSlots({
        workDay: {
          startMin: null,
          endMin: null,
          breakStartMin: null,
          breakEndMin: null,
        },
        durationMin: 60,
      });
      expect(slots).toEqual([]);
    });

    it('generates 30-min grid slots', () => {
      const slots = computeSlots({
        workDay: {
          startMin: 540,
          endMin: 660,
          breakStartMin: null,
          breakEndMin: null,
        },
        durationMin: 30,
      });
      expect(slots).toEqual(['09:00', '09:30', '10:00', '10:30']);
    });

    it('respects service duration', () => {
      const slots = computeSlots({
        workDay: {
          startMin: 540,
          endMin: 600,
          breakStartMin: null,
          breakEndMin: null,
        },
        durationMin: 30,
      });
      // 09:00-09:30 и 09:30-10:00
      expect(slots).toEqual(['09:00', '09:30']);
    });

    it('skips break time', () => {
      const slots = computeSlots({
        workDay: {
          startMin: 540,
          endMin: 960,
          breakStartMin: 720,
          breakEndMin: 780,
        },
        durationMin: 60,
      });
      expect(slots).toContain('11:00'); // 11:00-12:00 заканчивается у перерыва
      expect(slots).not.toContain('11:30'); // пересекает перерыв
      expect(slots).not.toContain('12:00');
      expect(slots).not.toContain('12:30');
      expect(slots).toContain('13:00'); // стартует сразу после перерыва
      expect(slots).toContain('15:00'); // 15:00-16:00
    });

    it('excludes busy ranges', () => {
      const slots = computeSlots({
        workDay: {
          startMin: 540,
          endMin: 900,
          breakStartMin: null,
          breakEndMin: null,
        },
        durationMin: 60,
        busyRanges: [{ startMin: 660, endMin: 720 }],
      });
      expect(slots).not.toContain('10:30'); // 10:30-11:30 пересекается
      expect(slots).not.toContain('11:00'); // 11:00-12:00 пересекается
      expect(slots).not.toContain('11:30'); // 11:30-12:30 пересекается
      expect(slots).toContain('10:00'); // заканчивается у начала занятого
      expect(slots).toContain('12:00'); // стартует после занятого
    });
  });
});
