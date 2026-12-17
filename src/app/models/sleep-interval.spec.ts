import { localDateKey, manualSleepInterval, minutesInRange, sleepInterval } from './sleep-interval';
import { SleepEntry } from './sleep.model';

describe('Sleep intervals', () => {
  const night: SleepEntry = {
    id: 'night', childId: 'child', date: '2026-01-31',
    startTime: '22:30', endTime: '06:15', duration: 465,
  };

  it('reads legacy manual dates as the start date and advances to the next local month', () => {
    expect(sleepInterval(night)).toEqual({
      start: new Date(2026, 0, 31, 22, 30),
      end: new Date(2026, 1, 1, 6, 15),
    });
  });

  it('recovers the local wake day of historical timer entries stored with a UTC date', () => {
    const wake = new Date(2026, 1, 1, 0, 15);
    const timer = {
      ...night, date: wake.toISOString().slice(0, 10), endTime: '00:15', duration: 105,
      notes: 'Tracking automat', createdAt: wake.toISOString(),
    };
    expect(sleepInterval(timer)).toEqual({ start: new Date(2026, 0, 31, 22, 30), end: wake });
  });

  it('uses the next local date across daylight saving transitions', () => {
    const { start, end } = manualSleepInterval({ ...night, date: '2026-03-28' });
    expect(localDateKey(end)).toBe('2026-03-29');
    expect(end.getHours()).toBe(6);
    expect(minutesInRange(start, end, start, end))
      .toBe(night.duration + end.getTimezoneOffset() - start.getTimezoneOffset());
  });

  it('counts only elapsed minutes within each window without losing a minute at midnight', () => {
    const start = new Date(2026, 0, 31, 23, 55, 30);
    const end = new Date(2026, 1, 1, 0, 10, 30);
    const midnight = new Date(2026, 1, 1);
    const first = minutesInRange(start, end, start, midnight);
    const second = minutesInRange(start, end, midnight, end);
    expect(first + second).toBe(15);
    expect(minutesInRange(start, end, midnight, new Date(2026, 1, 1, 0, 3))).toBe(3);
    expect(minutesInRange(start, end, end, new Date(2026, 1, 2))).toBe(0);
    expect(minutesInRange(start, end, end, start)).toBe(0);
  });
});
