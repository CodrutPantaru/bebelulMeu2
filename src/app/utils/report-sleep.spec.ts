import type { SleepEntry } from '../models/report-types';
import {
  computeSleepSeriesByDay, computeSummary, filterSleepByDateRange, sleepSlicesByDay,
} from './report-utils';

describe('Sleep in daily reports', () => {
  const first = new Date(2026, 11, 16);
  const second = new Date(2026, 11, 17);
  const night: SleepEntry = {
    id: 'one-sleep',
    start: new Date(2026, 11, 16, 23, 45).toISOString(),
    end: new Date(2026, 11, 17, 0, 30).toISOString(),
  };
  const summary = (from: Date, to: Date) =>
    computeSummary([], [], [night], [], [], [], [], [], [], [], [], [], [], from, to).sleep;

  it('counts one session and splits its duration between the two chart and PDF days', () => {
    expect(summary(first, second)).toEqual({
      totalDurationHours: 0.75, entriesCount: 1, averageDurationPerDayHours: 0.375,
    });
    expect(computeSleepSeriesByDay([night], first, second)).toEqual([
      { date: '2026-12-16', totalHours: 0.25 }, { date: '2026-12-17', totalHours: 0.5 },
    ]);
    const parts = sleepSlicesByDay([night], first, second);
    expect(parts.map(part => part.minutes)).toEqual([15, 30]);
    expect(parts[0].end).toEqual(second);
    expect(parts[1].start).toEqual(second);
  });

  it('includes only the time inside the selected day', () => {
    expect(filterSleepByDateRange([night], second, second)).toEqual([night]);
    expect(summary(first, first).totalDurationHours).toBe(0.25);
    expect(summary(second, second).totalDurationHours).toBe(0.5);
    expect(filterSleepByDateRange([{ ...night, end: second.toISOString() }], second, second)).toEqual([]);
  });
});
