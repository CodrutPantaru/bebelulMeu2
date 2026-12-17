import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AnalyticsService } from '../../services/analytics.service';
import { AuthService } from '../../services/auth.service';
import { ModalService } from '../../services/modal.service';
import { SleepService } from '../../services/sleep.service';
import { StorageService } from '../../services/storage.service';
import { SupabaseService } from '../../services/supabase.service';
import { UserScopedStorageService } from '../../services/user-scoped-storage.service';
import { testAppProviders } from '../../testing/test-providers';
import { LandingComponent } from '../landing/landing.component';
import { SleepingComponent } from './sleeping.component';

describe('Sleep entry and wake status', () => {
  const child = { id: 'baby', birthDate: '2025-11-11' };
  let service: SleepService;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 1, 1, 0, 30));
    await TestBed.configureTestingModule({
      imports: [LandingComponent, SleepingComponent],
      providers: [
        ...testAppProviders,
        { provide: SupabaseService, useValue: { getClient: () => ({}) } },
        { provide: AuthService, useValue: { user: () => null, hasProAccess: () => false } },
        { provide: AnalyticsService, useValue: { trackCoreAction: vi.fn() } },
        { provide: ModalService, useValue: { openAddSleep: vi.fn(), closeAddSleep: vi.fn() } },
        {
          provide: StorageService,
          useValue: {
            children: () => [child], activeChildId: () => child.id,
            getChild: () => child, getActiveChild: () => child,
          },
        },
        {
          provide: UserScopedStorageService,
          useValue: { scope: () => 'guest', getItem: () => null, setItem: vi.fn(), removeItem: vi.fn() },
        },
      ],
    }).compileComponents();
    service = TestBed.inject(SleepService);
    TestBed.flushEffects();
  });

  afterEach(() => vi.useRealTimers());

  it('previews the next wake date and rejects an empty or future interval', () => {
    const page = TestBed.createComponent(SleepingComponent).componentInstance;
    page.openModal();
    page.updateFormDate('2026-01-31');
    page.updateFormStartTime('21:45');
    page.updateFormEndTime('21:45');
    expect(page.isSleepFormValid()).toBe(false);
    page.updateFormEndTime('07:30');
    expect(page.formInterval()?.end).toEqual(new Date(2026, 1, 1, 7, 30));
    page.saveSleep();
    expect(service.getAllSleep()).toHaveLength(0);
    page.updateFormEndTime('00:25');
    page.saveSleep();
    expect(page.todaySleep()?.totalMinutes).toBe(25);
    expect(service.getAllSleep()[0].duration).toBe(160);
  });

  it('uses the last completed wake and suppresses overdue alerts while tracking', () => {
    const page = TestBed.createComponent(LandingComponent).componentInstance;
    service.setFromDrive([
      { id: 'nap', childId: child.id, date: '2026-01-31', startTime: '15:00', endTime: '16:00', duration: 60 },
      { id: 'future', childId: child.id, date: '2026-02-02', startTime: '10:00', endTime: '11:00', duration: 60 },
      { id: 'night', childId: child.id, date: '2026-01-31', startTime: '21:00', endTime: '00:20', duration: 200 },
    ]);
    expect(page.lastWakeTime()).toEqual(new Date(2026, 1, 1, 0, 20));
    expect(page.isSleepOverdue(child.id)).toBe(false);
    page.currentTime.set(new Date(2026, 1, 1, 6));
    expect(page.isSleepOverdue(child.id)).toBe(true);
    service.startSleepTracking(child.id);
    expect(page.isSleepOverdue(child.id)).toBe(false);
  });
});
