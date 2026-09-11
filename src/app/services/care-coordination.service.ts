import { Injectable, computed, effect, inject, signal } from '@angular/core';
import {
  CareSummarySnapshot,
  FamilyMember,
  PediatricSnapshot,
  PediatricVisit,
  ShiftHandoff,
} from '../models/care.model';
import { DiaperService } from './diaper.service';
import { FeedingService } from './feeding.service';
import { MeasurementService } from './measurement.service';
import { SleepService } from './sleep.service';
import { TemperatureService } from './temperature.service';
import { TreatmentService } from './treatment.service';
import { UserScopedStorageService } from './user-scoped-storage.service';

@Injectable({ providedIn: 'root' })
export class CareCoordinationService {
  private readonly familyStorageKey = 'care_family_members';
  private readonly activeCaregiverStorageKey = 'care_active_caregiver';
  private readonly handoffStorageKey = 'care_shift_handoffs';
  private readonly visitStorageKey = 'care_pediatric_visits';

  private readonly scopedStorage = inject(UserScopedStorageService);
  private readonly feedingService = inject(FeedingService);
  private readonly sleepService = inject(SleepService);
  private readonly diaperService = inject(DiaperService);
  private readonly temperatureService = inject(TemperatureService);
  private readonly treatmentService = inject(TreatmentService);
  private readonly measurementService = inject(MeasurementService);

  private readonly familyMembersSignal = signal<FamilyMember[]>([]);
  private readonly activeCaregiverIdSignal = signal<string | null>(null);
  private readonly handoffsSignal = signal<ShiftHandoff[]>([]);
  private readonly visitsSignal = signal<PediatricVisit[]>([]);

  readonly familyMembers = computed(() => this.familyMembersSignal());
  readonly activeCaregiverId = computed(() => this.activeCaregiverIdSignal());
  readonly handoffs = computed(() => this.handoffsSignal());
  readonly visits = computed(() => this.visitsSignal());

  constructor() {
    effect(() => {
      this.scopedStorage.scope();
      this.reload();
    });
  }

  addFamilyMember(member: Omit<FamilyMember, 'id' | 'createdAt' | 'updatedAt'>): FamilyMember {
    const now = new Date().toISOString();
    const created: FamilyMember = {
      ...member,
      id: this.generateId('family'),
      createdAt: now,
      updatedAt: now,
    };
    this.saveFamilyMembers([...this.familyMembersSignal(), created]);
    if (!this.activeCaregiverIdSignal()) this.setActiveCaregiver(created.id);
    return created;
  }

  updateFamilyMember(id: string, updates: Partial<Omit<FamilyMember, 'id' | 'createdAt'>>): void {
    const now = new Date().toISOString();
    this.saveFamilyMembers(
      this.familyMembersSignal().map((member) =>
        member.id === id ? { ...member, ...updates, updatedAt: now } : member,
      ),
    );
  }

  deleteFamilyMember(id: string): void {
    this.saveFamilyMembers(this.familyMembersSignal().filter((member) => member.id !== id));
    if (this.activeCaregiverIdSignal() === id) this.setActiveCaregiver(null);
  }

  setActiveCaregiver(id: string | null): void {
    const validId = id && this.familyMembersSignal().some((member) => member.id === id) ? id : null;
    this.activeCaregiverIdSignal.set(validId);
    if (validId) this.scopedStorage.setItem(this.activeCaregiverStorageKey, validId);
    else this.scopedStorage.removeItem(this.activeCaregiverStorageKey);
  }

  createHandoff(input: {
    childId: string;
    from: Date;
    to: Date;
    fromMemberId?: string;
    toMemberId?: string;
    note?: string;
    priorities?: string[];
  }): ShiftHandoff {
    const handoff: ShiftHandoff = {
      id: this.generateId('handoff'),
      childId: input.childId,
      fromMemberId: input.fromMemberId || undefined,
      toMemberId: input.toMemberId || undefined,
      note: input.note?.trim() || undefined,
      priorities: (input.priorities || []).map((item) => item.trim()).filter(Boolean),
      summary: this.buildSummary(input.childId, input.from, input.to),
      createdAt: new Date().toISOString(),
    };
    this.saveHandoffs([handoff, ...this.handoffsSignal()].slice(0, 50));
    if (input.toMemberId) this.setActiveCaregiver(input.toMemberId);
    return handoff;
  }

  deleteHandoff(id: string): void {
    this.saveHandoffs(this.handoffsSignal().filter((handoff) => handoff.id !== id));
  }

  getHandoffsForChild(childId: string): ShiftHandoff[] {
    return this.handoffsSignal()
      .filter((handoff) => handoff.childId === childId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  savePediatricVisit(
    visit: Omit<PediatricVisit, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  ): PediatricVisit {
    const now = new Date().toISOString();
    const existing = visit.id
      ? this.visitsSignal().find((candidate) => candidate.id === visit.id)
      : undefined;
    const saved: PediatricVisit = {
      ...visit,
      id: existing?.id || this.generateId('visit'),
      questions: visit.questions.map((question) => question.trim()).filter(Boolean),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    const next = existing
      ? this.visitsSignal().map((candidate) => (candidate.id === saved.id ? saved : candidate))
      : [saved, ...this.visitsSignal()];
    this.saveVisits(next);
    return saved;
  }

  completePediatricVisit(id: string): void {
    this.saveVisits(
      this.visitsSignal().map((visit) =>
        visit.id === id
          ? { ...visit, status: 'completed' as const, updatedAt: new Date().toISOString() }
          : visit,
      ),
    );
  }

  deletePediatricVisit(id: string): void {
    this.saveVisits(this.visitsSignal().filter((visit) => visit.id !== id));
  }

  getVisitsForChild(childId: string): PediatricVisit[] {
    return this.visitsSignal()
      .filter((visit) => visit.childId === childId)
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  }

  buildSummary(childId: string, from: Date, to: Date): CareSummarySnapshot {
    const fromMs = from.getTime();
    const toMs = to.getTime();
    const inRange = (value: string | Date): boolean => {
      const timestamp = new Date(value).getTime();
      return Number.isFinite(timestamp) && timestamp >= fromMs && timestamp <= toMs;
    };

    const feedings = this.feedingService
      .allFeedings()
      .filter((entry) => entry.childId === childId && inRange(entry.timestamp));
    const diapers = this.diaperService
      .allDiaperChanges()
      .filter((entry) => entry.childId === childId && inRange(entry.timestamp));
    const doses = this.treatmentService
      .allDoses()
      .filter((entry) => entry.childId === childId && !entry.skipped && inRange(entry.takenAt));
    const temperatures = this.temperatureService
      .getAllTemperatures()()
      .filter((entry) => entry.childId === childId && inRange(entry.date))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const sleeps = this.sleepService
      .getAllSleep()
      .filter((entry) => entry.childId === childId && inRange(this.sleepStart(entry.date, entry.startTime)));

    const lastFeeding = [...feedings].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    )[0];
    const lastDiaper = [...diapers].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    )[0];
    const lastDose = [...doses].sort(
      (a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime(),
    )[0];
    const lastSleep = [...sleeps].sort(
      (a, b) =>
        this.sleepStart(b.date, b.startTime).getTime() -
        this.sleepStart(a.date, a.startTime).getTime(),
    )[0];

    return {
      from: from.toISOString(),
      to: to.toISOString(),
      feedingCount: feedings.length,
      totalMilkMl: Math.round(feedings.reduce((sum, entry) => sum + (Number(entry.volumeMl) || 0), 0)),
      sleepCount: sleeps.length,
      sleepMinutes: sleeps.reduce((sum, entry) => sum + (Number(entry.duration) || 0), 0),
      diaperCount: diapers.length,
      wetDiaperCount: diapers.filter((entry) => entry.type === 'wet').length,
      stoolDiaperCount: diapers.filter((entry) => entry.type === 'poop').length,
      doseCount: doses.length,
      temperatureCount: temperatures.length,
      latestTemperatureC: temperatures[0]?.value,
      latestTemperatureAt: temperatures[0]
        ? new Date(temperatures[0].date).toISOString()
        : undefined,
      lastFeedingAt: lastFeeding?.timestamp,
      lastSleepEndedAt: lastSleep
        ? this.sleepEnd(lastSleep.date, lastSleep.startTime, lastSleep.endTime).toISOString()
        : undefined,
      lastDiaperAt: lastDiaper?.timestamp,
      lastDoseAt: lastDose?.takenAt,
    };
  }

  buildPediatricSnapshot(childId: string, days = 7): PediatricSnapshot {
    const to = new Date();
    const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000);
    const measurements = this.measurementService.getMeasurementsByChild(childId)();
    const latest = (type: 'weight' | 'height' | 'headCircumference') =>
      [...measurements]
        .filter((measurement) => measurement.type === type)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    const weight = latest('weight');
    const height = latest('height');
    const head = latest('headCircumference');

    return {
      summary: this.buildSummary(childId, from, to),
      latestWeightGrams: weight?.value,
      latestWeightAt: weight ? new Date(weight.date).toISOString() : undefined,
      latestHeightCm: height?.value,
      latestHeightAt: height ? new Date(height.date).toISOString() : undefined,
      latestHeadCircumferenceCm: head?.value,
      latestHeadCircumferenceAt: head ? new Date(head.date).toISOString() : undefined,
      activeTreatments: this.treatmentService
        .getActiveTreatmentsByChild(childId)()
        .map((treatment) => treatment.medicineName)
        .filter(Boolean),
    };
  }

  exportData(): {
    familyMembers: FamilyMember[];
    activeCaregiverId: string | null;
    shiftHandoffs: ShiftHandoff[];
    pediatricVisits: PediatricVisit[];
  } {
    return {
      familyMembers: this.familyMembersSignal(),
      activeCaregiverId: this.activeCaregiverIdSignal(),
      shiftHandoffs: this.handoffsSignal(),
      pediatricVisits: this.visitsSignal(),
    };
  }

  setFromDrive(data: {
    familyMembers?: FamilyMember[];
    activeCaregiverId?: string | null;
    shiftHandoffs?: ShiftHandoff[];
    pediatricVisits?: PediatricVisit[];
  }): void {
    if (Array.isArray(data.familyMembers)) this.saveFamilyMembers(data.familyMembers);
    if (Array.isArray(data.shiftHandoffs)) this.saveHandoffs(data.shiftHandoffs);
    if (Array.isArray(data.pediatricVisits)) this.saveVisits(data.pediatricVisits);
    if ('activeCaregiverId' in data) {
      this.setActiveCaregiver(data.activeCaregiverId || null);
    }
  }

  private reload(): void {
    this.familyMembersSignal.set(this.loadArray<FamilyMember>(this.familyStorageKey));
    this.handoffsSignal.set(this.loadArray<ShiftHandoff>(this.handoffStorageKey));
    this.visitsSignal.set(this.loadArray<PediatricVisit>(this.visitStorageKey));
    const activeId = this.scopedStorage.getItem(this.activeCaregiverStorageKey);
    this.activeCaregiverIdSignal.set(
      activeId && this.familyMembersSignal().some((member) => member.id === activeId)
        ? activeId
        : null,
    );
  }

  private loadArray<T>(key: string): T[] {
    try {
      const raw = this.scopedStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private saveFamilyMembers(members: FamilyMember[]): void {
    this.familyMembersSignal.set(members);
    this.scopedStorage.setItem(this.familyStorageKey, JSON.stringify(members));
  }

  private saveHandoffs(handoffs: ShiftHandoff[]): void {
    this.handoffsSignal.set(handoffs);
    this.scopedStorage.setItem(this.handoffStorageKey, JSON.stringify(handoffs));
  }

  private saveVisits(visits: PediatricVisit[]): void {
    this.visitsSignal.set(visits);
    this.scopedStorage.setItem(this.visitStorageKey, JSON.stringify(visits));
  }

  private sleepStart(date: string, time: string): Date {
    return new Date(`${date}T${time}:00`);
  }

  private sleepEnd(date: string, startTime: string, endTime: string): Date {
    const start = this.sleepStart(date, startTime);
    const end = new Date(`${date}T${endTime}:00`);
    if (end.getTime() < start.getTime()) end.setDate(end.getDate() + 1);
    return end;
  }

  private generateId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}
