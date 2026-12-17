import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Header } from '../../components/header/header';
import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';
import {
  CareSummarySnapshot,
  FamilyMember,
  FamilyRole,
  PediatricVisit,
  PediatricVisitStatus,
  ShiftHandoff,
} from '../../models/care.model';
import { AnalyticsService } from '../../services/analytics.service';
import { CareCoordinationService } from '../../services/care-coordination.service';
import { ModalService } from '../../services/modal.service';
import { StorageService } from '../../services/storage.service';
import { ToastService } from '../../services/toast.service';

type CareSection = 'family' | 'handoff' | 'pediatric';

interface MemberForm {
  name: string;
  role: FamilyRole;
  phone: string;
  notes: string;
}

interface VisitForm {
  scheduledAt: string;
  doctorName: string;
  clinic: string;
  reason: string;
  symptoms: string;
  questions: string;
  preparationNotes: string;
  outcome: string;
  recommendations: string;
  nextVisitAt: string;
  status: PediatricVisitStatus;
}

@Component({
  selector: 'app-care-hub',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslateModule,
    Header,
    PageFooterComponent,
    ModalLayoutComponent,
  ],
  templateUrl: './care-hub.component.html',
  styleUrl: './care-hub.component.css',
})
export class CareHubComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly storage = inject(StorageService);
  private readonly care = inject(CareCoordinationService);
  private readonly toast = inject(ToastService);
  private readonly translate = inject(TranslateService);
  private readonly modal = inject(ModalService);
  private readonly analytics = inject(AnalyticsService);
  private readonly document = inject(DOCUMENT);

  readonly section = signal<CareSection>(this.readSection());
  readonly activeChild = computed(() => this.storage.getActiveChild());
  readonly familyMembers = this.care.familyMembers;
  readonly activeCaregiverId = this.care.activeCaregiverId;
  readonly childHandoffs = computed(() => {
    const child = this.activeChild();
    return child ? this.care.getHandoffsForChild(child.id) : [];
  });
  readonly childVisits = computed(() => {
    const child = this.activeChild();
    return child ? this.care.getVisitsForChild(child.id) : [];
  });
  readonly plannedVisits = computed(() =>
    this.childVisits().filter((visit) => visit.status === 'planned'),
  );
  readonly completedVisits = computed(() =>
    this.childVisits()
      .filter((visit) => visit.status === 'completed')
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()),
  );

  readonly memberModalOpen = signal(false);
  readonly editingMemberId = signal<string | null>(null);
  memberForm: MemberForm = this.emptyMemberForm();

  readonly handoffFrom = signal(this.toLocalDateTime(new Date(Date.now() - 8 * 60 * 60 * 1000)));
  readonly handoffTo = signal(this.toLocalDateTime(new Date()));
  readonly handoffFromMemberId = signal<string>('');
  readonly handoffToMemberId = signal<string>('');
  readonly handoffNote = signal('');
  readonly handoffPriorities = signal('');
  readonly currentSummary = computed(() => {
    const child = this.activeChild();
    if (!child) return null;
    const from = new Date(this.handoffFrom());
    const to = new Date(this.handoffTo());
    if (!this.validRange(from, to)) return null;
    return this.care.buildSummary(child.id, from, to);
  });

  readonly visitModalOpen = signal(false);
  readonly editingVisitId = signal<string | null>(null);
  readonly selectedVisit = signal<PediatricVisit | null>(null);
  visitForm: VisitForm = this.emptyVisitForm();
  readonly pediatricSnapshot = computed(() => {
    const child = this.activeChild();
    return child ? this.care.buildPediatricSnapshot(child.id) : null;
  });

  readonly roles: FamilyRole[] = [
    'mother',
    'father',
    'partner',
    'grandmother',
    'grandfather',
    'nanny',
    'other',
  ];

  constructor() {
    if (!this.activeChild()) {
      void this.router.navigate(['/'], { replaceUrl: true });
      return;
    }

    this.route.paramMap.subscribe(() => this.section.set(this.readSection()));
    this.handoffFromMemberId.set(this.activeCaregiverId() || '');
  }

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  headerTitleKey(): string {
    return `care.tabs.${this.section()}`;
  }

  footerActionLabelKey(): string {
    if (this.section() === 'family') return 'care.family.add';
    if (this.section() === 'pediatric') return 'care.pediatric.add';
    return 'care.handoff.save';
  }

  footerAction(): void {
    if (this.section() === 'family') {
      this.openAddMember();
      return;
    }
    if (this.section() === 'pediatric') {
      this.openAddVisit();
      return;
    }
    this.saveHandoff();
  }

  footerActionDisabled(): boolean {
    if (this.section() !== 'handoff') return false;
    return !this.activeChild() || !this.validRange(new Date(this.handoffFrom()), new Date(this.handoffTo()));
  }

  openSection(section: CareSection): void {
    void this.router.navigate(['/care', section]);
  }

  openAddMember(): void {
    this.editingMemberId.set(null);
    this.memberForm = this.emptyMemberForm();
    this.memberModalOpen.set(true);
  }

  openEditMember(member: FamilyMember): void {
    this.editingMemberId.set(member.id);
    this.memberForm = {
      name: member.name,
      role: member.role,
      phone: member.phone || '',
      notes: member.notes || '',
    };
    this.memberModalOpen.set(true);
  }

  closeMemberModal(): void {
    this.memberModalOpen.set(false);
    this.editingMemberId.set(null);
  }

  saveMember(): void {
    const name = this.memberForm.name.trim();
    if (!name) return;
    const payload = {
      name,
      role: this.memberForm.role,
      phone: this.memberForm.phone.trim() || undefined,
      notes: this.memberForm.notes.trim() || undefined,
    };
    const editingId = this.editingMemberId();
    if (editingId) this.care.updateFamilyMember(editingId, payload);
    else this.care.addFamilyMember(payload);
    this.analytics.trackCoreAction('family_member_saved', 'family');
    this.toast.success(this.translate.instant('care.messages.memberSaved'));
    this.closeMemberModal();
  }

  async deleteMember(member: FamilyMember): Promise<void> {
    const confirmed = await this.modal.openConfirm(
      this.translate.instant('care.family.deleteTitle'),
      this.translate.instant('care.family.deleteMessage', { name: member.name }),
      this.translate.instant('common.delete'),
      this.translate.instant('common.cancel'),
    );
    if (!confirmed) return;
    this.care.deleteFamilyMember(member.id);
    this.toast.success(this.translate.instant('care.messages.memberDeleted'));
  }

  setActiveCaregiver(id: string): void {
    this.care.setActiveCaregiver(id);
    this.handoffFromMemberId.set(id);
    this.toast.success(this.translate.instant('care.messages.caregiverChanged'));
  }

  setPresetHours(hours: number): void {
    const to = new Date();
    this.handoffTo.set(this.toLocalDateTime(to));
    this.handoffFrom.set(this.toLocalDateTime(new Date(to.getTime() - hours * 60 * 60 * 1000)));
  }

  saveHandoff(): void {
    const child = this.activeChild();
    const from = new Date(this.handoffFrom());
    const to = new Date(this.handoffTo());
    if (!child || !this.validRange(from, to)) {
      this.toast.error(this.translate.instant('care.messages.invalidInterval'));
      return;
    }
    this.care.createHandoff({
      childId: child.id,
      from,
      to,
      fromMemberId: this.handoffFromMemberId() || undefined,
      toMemberId: this.handoffToMemberId() || undefined,
      note: this.handoffNote(),
      priorities: this.lines(this.handoffPriorities()),
    });
    this.analytics.trackCoreAction('shift_handoff_saved', 'shift_summary');
    this.handoffNote.set('');
    this.handoffPriorities.set('');
    this.handoffFromMemberId.set(this.handoffToMemberId() || this.activeCaregiverId() || '');
    this.handoffToMemberId.set('');
    this.toast.success(this.translate.instant('care.messages.handoffSaved'));
  }

  async deleteHandoff(handoff: ShiftHandoff): Promise<void> {
    const confirmed = await this.modal.openConfirm(
      this.translate.instant('care.handoff.deleteTitle'),
      this.translate.instant('care.handoff.deleteMessage'),
      this.translate.instant('common.delete'),
      this.translate.instant('common.cancel'),
    );
    if (!confirmed) return;
    this.care.deleteHandoff(handoff.id);
  }

  openAddVisit(): void {
    this.editingVisitId.set(null);
    this.visitForm = this.emptyVisitForm();
    this.visitModalOpen.set(true);
  }

  openEditVisit(visit: PediatricVisit): void {
    this.editingVisitId.set(visit.id);
    this.visitForm = {
      scheduledAt: this.toLocalDateTime(new Date(visit.scheduledAt)),
      doctorName: visit.doctorName || '',
      clinic: visit.clinic || '',
      reason: visit.reason,
      symptoms: visit.symptoms || '',
      questions: visit.questions.join('\n'),
      preparationNotes: visit.preparationNotes || '',
      outcome: visit.outcome || '',
      recommendations: visit.recommendations || '',
      nextVisitAt: visit.nextVisitAt
        ? this.toLocalDateTime(new Date(visit.nextVisitAt))
        : '',
      status: visit.status,
    };
    this.visitModalOpen.set(true);
  }

  closeVisitModal(): void {
    this.visitModalOpen.set(false);
    this.editingVisitId.set(null);
  }

  saveVisit(): void {
    const child = this.activeChild();
    const scheduledAt = new Date(this.visitForm.scheduledAt);
    if (!child || !this.visitForm.reason.trim() || Number.isNaN(scheduledAt.getTime())) return;

    this.care.savePediatricVisit({
      id: this.editingVisitId() || undefined,
      childId: child.id,
      scheduledAt: scheduledAt.toISOString(),
      doctorName: this.visitForm.doctorName.trim() || undefined,
      clinic: this.visitForm.clinic.trim() || undefined,
      reason: this.visitForm.reason.trim(),
      symptoms: this.visitForm.symptoms.trim() || undefined,
      questions: this.lines(this.visitForm.questions),
      preparationNotes: this.visitForm.preparationNotes.trim() || undefined,
      outcome: this.visitForm.outcome.trim() || undefined,
      recommendations: this.visitForm.recommendations.trim() || undefined,
      nextVisitAt: this.visitForm.nextVisitAt
        ? new Date(this.visitForm.nextVisitAt).toISOString()
        : undefined,
      status: this.visitForm.status,
    });
    this.analytics.trackCoreAction('pediatric_visit_saved', 'pediatric_visit');
    this.toast.success(this.translate.instant('care.messages.visitSaved'));
    this.closeVisitModal();
  }

  completeVisit(visit: PediatricVisit): void {
    this.care.completePediatricVisit(visit.id);
    this.analytics.trackCoreAction('pediatric_visit_completed', 'pediatric_visit');
    this.toast.success(this.translate.instant('care.messages.visitCompleted'));
  }

  async deleteVisit(visit: PediatricVisit): Promise<void> {
    const confirmed = await this.modal.openConfirm(
      this.translate.instant('care.pediatric.deleteTitle'),
      this.translate.instant('care.pediatric.deleteMessage'),
      this.translate.instant('common.delete'),
      this.translate.instant('common.cancel'),
    );
    if (!confirmed) return;
    this.care.deletePediatricVisit(visit.id);
    this.selectedVisit.set(null);
  }

  async shareCurrentHandoff(): Promise<void> {
    const summary = this.currentSummary();
    if (!summary) return;
    await this.shareOrCopy(
      this.translate.instant('care.handoff.shareTitle'),
      this.buildHandoffText(summary, {
        fromMemberId: this.handoffFromMemberId() || undefined,
        toMemberId: this.handoffToMemberId() || undefined,
        note: this.handoffNote() || undefined,
        priorities: this.lines(this.handoffPriorities()),
      }),
    );
  }

  async shareSavedHandoff(handoff: ShiftHandoff): Promise<void> {
    await this.shareOrCopy(
      this.translate.instant('care.handoff.shareTitle'),
      this.buildHandoffText(handoff.summary, handoff),
    );
  }

  async shareVisit(visit: PediatricVisit): Promise<void> {
    const snapshot = this.pediatricSnapshot();
    if (!snapshot) return;
    const lines = [
      this.translate.instant('care.pediatric.shareHeading', { child: this.activeChild()?.name || '' }),
      `${this.translate.instant('care.pediatric.date')}: ${this.formatDateTime(visit.scheduledAt)}`,
      `${this.translate.instant('care.pediatric.reason')}: ${visit.reason}`,
    ];
    if (visit.doctorName) lines.push(`${this.translate.instant('care.pediatric.doctor')}: ${visit.doctorName}`);
    if (visit.clinic) lines.push(`${this.translate.instant('care.pediatric.clinic')}: ${visit.clinic}`);
    if (visit.symptoms) lines.push(`${this.translate.instant('care.pediatric.symptoms')}: ${visit.symptoms}`);
    if (visit.questions.length) {
      lines.push('', this.translate.instant('care.pediatric.questions'));
      visit.questions.forEach((question) => lines.push(`- ${question}`));
    }
    lines.push('', this.translate.instant('care.pediatric.lastSevenDays'));
    lines.push(...this.summaryTextLines(snapshot.summary));
    if (snapshot.latestWeightGrams) {
      lines.push(
        `${this.translate.instant('care.pediatric.latestWeight')}: ${(snapshot.latestWeightGrams / 1000).toFixed(2)} kg`,
      );
    }
    if (snapshot.latestHeightCm) {
      lines.push(`${this.translate.instant('care.pediatric.latestHeight')}: ${snapshot.latestHeightCm} cm`);
    }
    if (snapshot.latestHeadCircumferenceCm) {
      lines.push(
        `${this.translate.instant('care.pediatric.latestHead')}: ${snapshot.latestHeadCircumferenceCm} cm`,
      );
    }
    if (snapshot.activeTreatments.length) {
      lines.push(
        `${this.translate.instant('care.pediatric.activeTreatments')}: ${snapshot.activeTreatments.join(', ')}`,
      );
    }
    if (visit.preparationNotes) lines.push('', visit.preparationNotes);
    await this.shareOrCopy(this.translate.instant('care.pediatric.shareTitle'), lines.join('\n'));
  }

  memberName(id?: string): string {
    if (!id) return this.translate.instant('care.handoff.unassigned');
    return this.familyMembers().find((member) => member.id === id)?.name ||
      this.translate.instant('care.handoff.unassigned');
  }

  roleLabel(role: FamilyRole): string {
    return this.translate.instant(`care.roles.${role}`);
  }

  memberInitials(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  formatDateTime(value?: string): string {
    if (!value) return this.translate.instant('care.notRecorded');
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return this.translate.instant('care.notRecorded');
    return new Intl.DateTimeFormat(this.translate.currentLang || 'ro', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }

  formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;
    if (!hours) return `${remaining} min`;
    return `${hours} h ${remaining} min`;
  }

  isVisitPast(visit: PediatricVisit): boolean {
    return new Date(visit.scheduledAt).getTime() < Date.now();
  }

  private buildHandoffText(
    summary: CareSummarySnapshot,
    context: Pick<ShiftHandoff, 'fromMemberId' | 'toMemberId' | 'note' | 'priorities'>,
  ): string {
    const lines = [
      this.translate.instant('care.handoff.shareHeading', { child: this.activeChild()?.name || '' }),
      ...(context.fromMemberId || context.toMemberId
        ? [`${this.memberName(context.fromMemberId)} → ${this.memberName(context.toMemberId)}`]
        : []),
      `${this.formatDateTime(summary.from)} – ${this.formatDateTime(summary.to)}`,
      '',
      ...this.summaryTextLines(summary),
    ];
    const events = [
      ['lastFeeding', summary.lastFeedingAt],
      ['lastSleep', summary.lastSleepEndedAt],
      ['lastDiaper', summary.lastDiaperAt],
      ['lastDose', summary.lastDoseAt],
    ].flatMap(([key, time]) => time
      ? [`${this.translate.instant('care.summary.' + key)}: ${this.formatDateTime(time)}`]
      : []);
    if (events.length) lines.push('', this.translate.instant('care.handoff.lastEvents'), ...events);
    if (context.priorities.length) {
      lines.push('', this.translate.instant('care.handoff.priorities'));
      context.priorities.forEach((priority) => lines.push(`- ${priority}`));
    }
    if (context.note) lines.push('', `${this.translate.instant('care.handoff.note')}: ${context.note}`);
    return lines.join('\n');
  }

  private summaryTextLines(summary: CareSummarySnapshot): string[] {
    return [
      `${this.translate.instant('care.summary.feedings')}: ${summary.feedingCount} (${summary.totalMilkMl} ml)`,
      `${this.translate.instant('care.summary.sleep')}: ${this.formatDuration(summary.sleepMinutes)}`,
      `${this.translate.instant('care.summary.diapers')}: ${summary.diaperCount}`,
      `${this.translate.instant('care.summary.doses')}: ${summary.doseCount}`,
      `${this.translate.instant('care.summary.temperature')}: ${
        summary.latestTemperatureC !== undefined
          ? `${summary.latestTemperatureC.toFixed(1)} °C`
          : this.translate.instant('care.notRecorded')
      }`,
    ];
  }

  private async shareOrCopy(title: string, text: string): Promise<void> {
    try {
      if (navigator.share) {
        await navigator.share({ title, text });
      } else {
        await navigator.clipboard.writeText(text);
        this.toast.success(this.translate.instant('care.messages.copied'));
      }
      this.analytics.trackCoreAction('care_summary_shared', this.section() === 'pediatric' ? 'pediatric_visit' : 'shift_summary');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      this.toast.error(this.translate.instant('care.messages.copyFailed'));
    }
  }

  private lines(value: string): string[] {
    return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  }

  private validRange(from: Date, to: Date): boolean {
    return !Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime()) && from.getTime() < to.getTime();
  }

  private readSection(): CareSection {
    const section = this.route.snapshot.paramMap.get('section');
    return section === 'handoff' || section === 'pediatric' ? section : 'family';
  }

  private emptyMemberForm(): MemberForm {
    return { name: '', role: 'mother', phone: '', notes: '' };
  }

  private emptyVisitForm(): VisitForm {
    return {
      scheduledAt: this.toLocalDateTime(new Date(Date.now() + 24 * 60 * 60 * 1000)),
      doctorName: '',
      clinic: '',
      reason: '',
      symptoms: '',
      questions: '',
      preparationNotes: '',
      outcome: '',
      recommendations: '',
      nextVisitAt: '',
      status: 'planned',
    };
  }

  private toLocalDateTime(date: Date): string {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 16);
  }
}
