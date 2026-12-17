import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DiaperService } from './diaper.service';
import { FeedingService } from './feeding.service';
import { MeasurementService } from './measurement.service';
import { SleepService } from './sleep.service';
import { TemperatureService } from './temperature.service';
import { TreatmentService } from './treatment.service';
import { UserScopedStorageService } from './user-scoped-storage.service';
import { CareCoordinationService } from './care-coordination.service';

describe('CareCoordinationService', () => {
  let service: CareCoordinationService;
  let stored: Map<string, string>;

  const feedings = signal<any[]>([]);
  const sleeps = signal<any[]>([]);
  const diapers = signal<any[]>([]);
  const temperatures = signal<any[]>([]);
  const doses = signal<any[]>([]);
  const treatments = signal<any[]>([]);
  const measurements = signal<any[]>([]);

  beforeEach(() => {
    stored = new Map<string, string>();
    feedings.set([]);
    sleeps.set([]);
    diapers.set([]);
    temperatures.set([]);
    doses.set([]);
    treatments.set([]);
    measurements.set([]);

    TestBed.configureTestingModule({
      providers: [
        CareCoordinationService,
        {
          provide: UserScopedStorageService,
          useValue: {
            scope: signal('guest'),
            getItem: (key: string) => stored.get(key) ?? null,
            setItem: (key: string, value: string) => stored.set(key, value),
            removeItem: (key: string) => stored.delete(key),
          },
        },
        { provide: FeedingService, useValue: { allFeedings: feedings } },
        { provide: SleepService, useValue: { getAllSleep: sleeps } },
        { provide: DiaperService, useValue: { allDiaperChanges: diapers } },
        {
          provide: TemperatureService,
          useValue: { getAllTemperatures: () => temperatures },
        },
        {
          provide: TreatmentService,
          useValue: {
            allDoses: doses,
            getActiveTreatmentsByChild: (childId: string) => () =>
              treatments().filter(
                (treatment) => treatment.childId === childId && treatment.status === 'active',
              ),
          },
        },
        {
          provide: MeasurementService,
          useValue: {
            getMeasurementsByChild: (childId: string) => () =>
              measurements().filter((measurement) => measurement.childId === childId),
          },
        },
      ],
    });

    service = TestBed.inject(CareCoordinationService);
    TestBed.flushEffects();
  });

  it('builds a shift summary from the activity data in the selected interval', () => {
    feedings.set([
      { id: 'f1', childId: 'child-1', volumeMl: 90, timestamp: '2026-09-11T08:00:00Z' },
      { id: 'f2', childId: 'child-1', volumeMl: 120, timestamp: '2026-09-11T11:00:00Z' },
      { id: 'f3', childId: 'other', volumeMl: 200, timestamp: '2026-09-11T10:00:00Z' },
    ]);
    sleeps.set([
      {
        id: 's1',
        childId: 'child-1',
        date: '2026-09-11',
        startTime: '09:00',
        endTime: '10:30',
        duration: 90,
      },
    ]);
    diapers.set([
      { id: 'd1', childId: 'child-1', type: 'wet', timestamp: '2026-09-11T08:30:00Z' },
      { id: 'd2', childId: 'child-1', type: 'poop', timestamp: '2026-09-11T12:00:00Z' },
    ]);
    temperatures.set([
      { id: 't1', childId: 'child-1', value: 37.4, date: new Date('2026-09-11T12:15:00Z') },
    ]);
    doses.set([
      { id: 'dose-1', childId: 'child-1', skipped: false, takenAt: '2026-09-11T10:00:00Z' },
      { id: 'dose-2', childId: 'child-1', skipped: true, takenAt: '2026-09-11T11:00:00Z' },
    ]);

    const summary = service.buildSummary(
      'child-1',
      new Date('2026-09-10T00:00:00Z'),
      new Date('2026-09-12T00:00:00Z'),
    );

    expect(summary.feedingCount).toBe(2);
    expect(summary.totalMilkMl).toBe(210);
    expect(summary.sleepMinutes).toBe(90);
    expect(summary.diaperCount).toBe(2);
    expect(summary.wetDiaperCount).toBe(1);
    expect(summary.stoolDiaperCount).toBe(1);
    expect(summary.doseCount).toBe(1);
    expect(summary.latestTemperatureC).toBe(37.4);
  });

  it('counts sleep only within the shift and omits wakes after the shift ends', () => {
    sleeps.set([
      { childId: 'A', date: '2026-12-15', startTime: '07:30', endTime: '09:00' },
      { childId: 'A', date: '2026-12-15', startTime: '15:40', endTime: '17:00' },
      { childId: 'B', date: '2026-12-15', startTime: '11:00', endTime: '12:00' },
    ]);
    const result = service.buildSummary('A', new Date('2026-12-15T08:00'), new Date('2026-12-15T16:00'));
    expect(result.sleepCount).toBe(2);
    expect(result.sleepMinutes).toBe(80);
    expect(result.lastSleepEndedAt).toBe(new Date('2026-12-15T09:00').toISOString());
  });

  it('uses the exact timer endpoints across midnight', () => {
    sleeps.set([{ childId: 'A', startAt: '2026-12-16T23:45:00Z', endAt: '2026-12-17T00:30:00Z' }]);
    const result = service.buildSummary('A', new Date('2026-12-17T00:00Z'), new Date('2026-12-17T08:00Z'));
    expect(result.sleepMinutes).toBe(30);
    expect(result.lastSleepEndedAt).toBe('2026-12-17T00:30:00.000Z');
  });

  it('persists family members and assigns the handoff recipient as active caregiver', () => {
    const mother = service.addFamilyMember({ name: 'Ana', role: 'mother' });
    const father = service.addFamilyMember({ name: 'Mihai', role: 'father' });

    expect(service.activeCaregiverId()).toBe(mother.id);

    const handoff = service.createHandoff({
      childId: 'child-1',
      from: new Date('2026-09-11T08:00:00Z'),
      to: new Date('2026-09-11T12:00:00Z'),
      fromMemberId: mother.id,
      toMemberId: father.id,
      priorities: ['Urmatoarea masa la 13:00'],
    });

    expect(service.activeCaregiverId()).toBe(father.id);
    expect(handoff.priorities).toEqual(['Urmatoarea masa la 13:00']);
    expect(JSON.parse(stored.get('care_shift_handoffs') || '[]')).toHaveLength(1);
  });

  it('builds the pediatric snapshot and preserves the active caregiver for legacy imports', () => {
    const caregiver = service.addFamilyMember({ name: 'Ana', role: 'mother' });
    measurements.set([
      {
        id: 'm1',
        childId: 'child-1',
        type: 'weight',
        value: 6100,
        date: new Date('2026-09-01T09:00:00Z'),
      },
      {
        id: 'm2',
        childId: 'child-1',
        type: 'weight',
        value: 6250,
        date: new Date('2026-09-10T09:00:00Z'),
      },
    ]);
    treatments.set([
      { id: 'tr1', childId: 'child-1', medicineName: 'Vitamina D', status: 'active' },
      { id: 'tr2', childId: 'child-1', medicineName: 'Tratament incheiat', status: 'completed' },
    ]);

    const snapshot = service.buildPediatricSnapshot('child-1');
    service.setFromDrive({ pediatricVisits: [] });

    expect(snapshot.latestWeightGrams).toBe(6250);
    expect(snapshot.activeTreatments).toEqual(['Vitamina D']);
    expect(service.activeCaregiverId()).toBe(caregiver.id);
  });
});
