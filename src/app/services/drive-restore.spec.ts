import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { testAppProviders } from '../testing/test-providers';
import { GoogleDriveService } from './google-drive.service';
import { StorageService } from './storage.service';
import { UserScopedStorageService } from './user-scoped-storage.service';

const date = '2026-04-04T10:00:00Z';
const child = (id: string) => ({
  id, name: id, birthDate: '2026-01-01', sex: 'male' as const, createdAt: date, lastModified: date,
});
const history = (childId: string, id = childId) => ({
  measurements: [{ id, childId, type: 'weight', value: 5000, date }],
  feedings: [{ id, childId, timestamp: date, type: 'formula', volumeMl: 100 }],
  sleeps: [{ id, childId, date: '2026-04-04', startTime: '08:00', endTime: '09:00', duration: 60 }],
  temperatures: [{ id, childId, date, value: 36.5 }],
  treatments: [{ id, childId, lastModified: date }],
  treatmentDoses: [{ id, childId, treatmentId: id, takenAt: date }],
  diaperChanges: [{ id, childId, timestamp: date }],
  foods: [{ id, childId, name: 'Test', introducedAt: date, lastModified: date }],
  childDiversificare: [{ childId, startedAt: date, lastModified: date }],
  childTeeth: [{ id, childId, toothId: 't1' }],
  developments: [{ id, childId, milestoneId: 'm1' }],
  shiftHandoffs: [{ id, childId, updatedAt: date }],
  pediatricVisits: [{ id, childId, scheduledAt: date }],
});

describe('Google Drive restore', () => {
  let service: StorageService;
  let stored: Map<string, string>;
  const loadFromDrive = vi.fn();
  const scope = signal('guest');
  const setItem = vi.fn((key: string, value: string) => { stored.set(key, value); });

  beforeEach(() => {
    stored = new Map();
    scope.set('guest');
    setItem.mockClear();
    loadFromDrive.mockReset();
    TestBed.configureTestingModule({
      providers: [
        ...testAppProviders,
        { provide: GoogleDriveService, useValue: { loadFromDrive } },
        { provide: UserScopedStorageService, useValue: {
          scope, setItem, getItem: (key: string) => stored.get(key) ?? null,
          removeItem: (key: string) => stored.delete(key),
        } },
      ],
    });
    service = TestBed.inject(StorageService);
    TestBed.tick();
  });

  it('merges just A, keeps B and shared stock, and is idempotent after a second import', async () => {
    const vaccine = { vaccineId: 'v1', dateAdministered: date };
    loadFromDrive.mockResolvedValueOnce({
      children: [child('B'), child('A')], activeChildId: 'B', ...history('B'),
      vaccineDoneMap: { B: [vaccine], A: [vaccine] },
      parentCare: { episodes: [{ id: 'B', childId: 'B', updatedAt: date }] },
      diapers: [{ id: 'lot', childId: 'global', stockCount: 8, usedBy: ['B'], lastModified: date }],
      formulas: [{ id: 'local', stockCount: 8, usedBy: ['B'], lastModified: date }],
    });
    await service.loadFromDriveFiltered(['A', 'B']);
    TestBed.tick();
    const before = service.exportAllDataForDrive();
    expect(before.activeChildId).toBe('B');
    loadFromDrive.mockResolvedValue({
      children: [child('A'), { ...child('B'), name: 'ignored', lastModified: '2026-05-01' }],
      activeChildId: 'A', ...history('A'),
      vaccineDoneMap: { A: ['v2'], B: [] },
      parentCare: { episodes: [{ id: 'A', childId: 'A', updatedAt: date }] },
      diapers: [{ id: 'lot', childId: 'global', stockCount: 7, usedBy: ['A'], lastModified: '2026-05-01' }],
      formulas: [],
    });
    for (let i = 0; i < 2; i++) {
      await service.loadFromDriveFiltered(['A']);
      TestBed.tick();
      const result = service.exportAllDataForDrive();
      expect(result.children).toEqual(before.children);
      expect(result.activeChildId).toBe('B');
      for (const key of Object.keys(history('B')) as (keyof ReturnType<typeof history>)[]) {
        expect(result[key].map(row => row.childId), key).toEqual(['B', 'A']);
        expect(result[key][0], key).toEqual(before[key][0]);
      }
      expect(result.parentCare.episodes.map(row => row.childId)).toEqual(['B', 'A']);
      expect(result.vaccineDoneMap).toEqual({
        A: [vaccine, { vaccineId: 'v2', dateAdministered: null }], B: [vaccine],
      });
      expect(result.diapers[0].usedBy).toEqual(['B', 'A']);
      expect(result.formulas).toEqual(before.formulas);
      expect(JSON.parse(stored.get('sleep_entries')!).map((row: { childId: string }) => row.childId)).toEqual(['B', 'A']);
    }
  });

  it('restores both users of shared lots across successive selections and merges natural keys', async () => {
    const shared = { id: 'lot', usedBy: ['A', 'B'], lastModified: date, stockCount: 6 };
    const backup = {
      children: [child('A'), child('B')],
      diapers: [{ ...shared, childId: 'global' }], formulas: [shared],
      childTeeth: history('A').childTeeth, developments: history('A').developments,
      vaccineDoneMap: { A: ['v1'] },
    };
    loadFromDrive.mockResolvedValue(backup);
    await service.loadFromDriveFiltered(['A']);
    expect(service.exportAllDataForDrive().formulas[0].usedBy).toEqual(['A']);
    await service.loadFromDriveFiltered(['B']);
    loadFromDrive.mockResolvedValue({
      ...backup,
      childTeeth: history('A', 'other-device').childTeeth,
      developments: history('A', 'other-device').developments,
      vaccineDoneMap: { A: [{ vaccineId: 'v1', dateAdministered: date }] },
    });
    await service.loadFromDriveFiltered(['A']);
    const result = service.exportAllDataForDrive();
    expect(result.diapers[0].usedBy).toEqual(['A', 'B']);
    expect(result.formulas[0].usedBy).toEqual(['A', 'B']);
    expect(result.childTeeth).toHaveLength(1);
    expect(result.developments).toHaveLength(1);
    expect(result.vaccineDoneMap['A']).toEqual([{ vaccineId: 'v1', dateAdministered: date }]);
  });

  it('keeps new local records and uses the newer revision of a matching entry', async () => {
    const feeding = history('A').feedings[0];
    loadFromDrive.mockResolvedValueOnce({ children: [child('A')], feedings: [
      feeding, { ...feeding, id: 'local-only' },
    ] });
    await service.loadFromDriveFiltered(['A']);
    loadFromDrive.mockResolvedValueOnce({ children: [child('A')], feedings: [
      { ...feeding, volumeMl: 120, updatedAt: '2026-05-01' },
    ] });
    await service.loadFromDriveFiltered(['A']);
    expect(service.exportAllDataForDrive().feedings.map(f => f.volumeMl)).toEqual([120, 100]);
  });

  it('rejects empty or stale selections, missing files and malformed sections before writing', async () => {
    setItem.mockClear();
    await expect(service.loadFromDriveFiltered([])).rejects.toThrow();
    expect(loadFromDrive).not.toHaveBeenCalled();
    for (const payload of [null, { children: [child('B')] },
      { children: [child('A')], ...history('A'), pediatricVisits: [null] },
      { children: [child('A')], sleeps: {} }, { children: [child('A')], feedings: [{ id: 'bad' }] }]) {
      loadFromDrive.mockResolvedValueOnce(payload);
      await expect(service.loadFromDriveFiltered(['A'])).rejects.toThrow();
    }
    expect(service.children()).toEqual([]);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('does not import into a different account after an asynchronous download', async () => {
    loadFromDrive.mockResolvedValueOnce({ children: [child('A')] });
    const restore = service.loadFromDriveFiltered(['A']);
    scope.set('other');
    await expect(restore).rejects.toThrow('AUTH_EXPIRED');
    expect(service.children()).toEqual([]);
  });

  it.each(['sleep_entries', 'temperatures_by_child', 'parent_care_v1'])(
    'rolls back earlier writes and in-memory records when saving %s fails', async failedKey => {
      loadFromDrive.mockResolvedValueOnce({ children: [child('B')], ...history('B') });
      await service.loadFromDriveFiltered(['B']);
      TestBed.tick();
      const before = service.exportAllDataForDrive();
      const original = new Map(stored);
      setItem.mockImplementation((key, value) => {
        if (key === failedKey && value.includes('"A"')) throw new Error('Storage full');
        stored.set(key, value);
      });
      try {
        loadFromDrive.mockResolvedValueOnce({
          children: [child('A')], ...history('A'),
          parentCare: { episodes: [{ id: 'A', childId: 'A', updatedAt: date }] },
        });
        await expect(service.loadFromDriveFiltered(['A'])).rejects.toThrow('Storage full');
        TestBed.tick();
        expect(service.exportAllDataForDrive()).toEqual({ ...before, exportedAt: expect.any(String) });
        expect(stored).toEqual(original);
      } finally {
        setItem.mockImplementation((key, value) => { stored.set(key, value); });
      }
    },
  );
});
