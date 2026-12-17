import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SleepService } from './sleep.service';
import { UserScopedStorageService } from './user-scoped-storage.service';

describe('SleepService across midnight', () => {
  const childId = 'baby';
  const night = { childId, date: '2026-01-31', startTime: '22:30', endTime: '06:15' };
  let service: SleepService;
  let data: Map<string, string>;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 1, 1, 7));
    data = new Map();
    TestBed.configureTestingModule({
      providers: [{
        provide: UserScopedStorageService,
        useValue: {
          scope: signal('guest'),
          getItem: (key: string) => data.get(key) ?? null,
          setItem: (key: string, value: string) => data.set(key, value),
          removeItem: (key: string) => data.delete(key),
        },
      }],
    });
    service = TestBed.inject(SleepService);
    TestBed.flushEffects();
  });

  afterEach(() => vi.useRealTimers());

  it('persists one manual session and allocates its minutes to each local day and chart', () => {
    const saved = service.addSleep(night);
    service.refresh();
    expect(service.getAllSleep()).toEqual([saved]);
    expect(saved).toMatchObject({
      duration: 465,
      startAt: new Date(2026, 0, 31, 22, 30).toISOString(),
      endAt: new Date(2026, 1, 1, 6, 15).toISOString(),
    });
    expect(service.getDailySummary(childId, '2026-01-31').totalMinutes).toBe(90);
    expect(service.getDailySummary(childId, '2026-02-01').totalMinutes).toBe(375);
    expect(service.getDailySummary('other', '2026-02-01').entries).toEqual([]);
    expect([...service.getMinutesByDay(childId, new Date(2026, 0, 31), new Date(2026, 1, 2))])
      .toEqual([['2026-01-31', 90], ['2026-02-01', 375]]);
  });

  it('handles a midnight boundary and recalculates both endpoints when the date changes', () => {
    const saved = service.addSleep(night);
    service.updateSleep(saved.id, { date: '2025-12-31', endTime: '00:00' });
    expect(service.getSleepById(saved.id)).toMatchObject({
      startAt: new Date(2025, 11, 31, 22, 30).toISOString(),
      endAt: new Date(2026, 0, 1).toISOString(),
      duration: 90,
    });
    expect(service.getDailySummary(childId, '2026-01-01').entries).toEqual([]);
  });

  it('restores a running timer, keeps exact instants on notes edits and stops only once', () => {
    const start = new Date(2026, 0, 31, 22, 30, 43);
    const end = new Date(2026, 1, 1, 0, 15, 5);
    vi.setSystemTime(start);
    service.startSleepTracking(childId);
    vi.setSystemTime(end);
    service.refresh();
    const saved = service.stopSleepTracking(childId)!;
    expect(service.stopSleepTracking(childId)).toBeNull();
    service.updateSleep(saved.id, { ...night, endTime: '00:15', notes: 'sleep' });
    expect(service.getSleepById(saved.id)).toMatchObject({
      startAt: start.toISOString(), endAt: end.toISOString(), date: night.date, duration: 104,
    });
    expect(service.getWeeklySummary(childId).at(-1)?.date).toBe('2026-02-01');
    expect(data.has('active_sleep_tracking')).toBe(false);
  });

  it('recognizes yesterday for legacy clock-only timers when the start clock is later', () => {
    data.set('active_sleep_tracking', JSON.stringify([{ childId, startTime: '22:30' }]));
    service.refresh();
    expect(service.getActiveTracking(childId)?.startTime).toBe(new Date(2026, 0, 31, 22, 30).toISOString());
    expect(service.stopSleepTracking(childId)?.duration).toBe(510);
  });

  it('orders restored entries by actual wake time regardless of storage order', () => {
    service.setFromDrive([
      { ...night, id: 'nap', startTime: '13:00', endTime: '15:00', duration: 120 },
      { ...night, id: 'overnight', duration: 465 },
    ]);
    expect(service.getSleepByChild(childId)().map(s => s.id)).toEqual(['overnight', 'nap']);
  });
});
