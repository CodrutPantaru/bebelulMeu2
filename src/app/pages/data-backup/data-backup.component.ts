import { Component, computed, inject, signal, effect } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { GoogleDriveService } from '../../services/google-drive.service';
import { StorageService } from '../../services/storage.service';
import { ToastService } from '../../services/toast.service';
import { ModalService } from '../../services/modal.service';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';
import { Header } from '../../components/header/header';
import { Child } from '../../models/child.model';
import type { Backup } from '../../services/drive-restore';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { AnalyticsService } from '../../services/analytics.service';

type Vaccine = Backup['vaccineDoneMap'][string][number];
type StockLot = Backup['diapers'][number] | Backup['formulas'][number];
type ChildRow = { childId: string; id?: string; milestoneId?: string; toothId?: string };

@Component({
  selector: 'app-data-backup',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, ModalLayoutComponent, Header, PageFooterComponent],
  templateUrl: './data-backup.component.html',
  styleUrls: ['./data-backup.component.css']
})
export class DataBackupComponent {
  private drive = inject(GoogleDriveService);
  private storage = inject(StorageService);
  private toast = inject(ToastService);
  private router = inject(Router);
  modal = inject(ModalService);
  private translate = inject(TranslateService);
  private document = inject(DOCUMENT);
  private analytics = inject(AnalyticsService);

  uploadState = signal<'idle' | 'running' | 'success' | 'error'>('idle');
  downloadState = signal<'idle' | 'running' | 'success' | 'error'>('idle');
  lastMessage = signal<string>('');
  showUploadConfirm = signal(false);
  showDownloadConfirm = signal(false);
  driveFileDetected = signal<boolean | null>(null);
  driveChildren = signal<Child[]>([]);
  pendingAction = signal<'upload' | 'download' | null>(null);
  
  selectedFromLocal = signal<Set<string>>(new Set());
  selectedFromDrive = signal<Set<string>>(new Set());
  
  fullPageLoading = signal(false);
  fullPageMessage = signal('');

  readonly canUpload = computed(() => this.showUploadConfirm() && !this.fullPageLoading()
    && this.driveFileDetected() !== null && (this.selectedFromLocal().size > 0 || this.selectedFromDrive().size > 0));
  readonly canDownload = computed(() => this.showDownloadConfirm() && !this.fullPageLoading()
    && this.driveFileDetected() === true && this.selectedFromDrive().size > 0);

  children = this.storage.children;

  get isDarkMode(): boolean {
    return (this.document as Document).documentElement.classList.contains('dark');
  }
  isLoggedIn = this.drive.isLoggedIn;
  reauthNeeded = this.drive.reauthNeeded;
  isUploading = this.drive.isUploadingToDrive;
  isLoading = this.drive.isLoadingFromDrive;

  constructor() {
    // Dacă user-ul se autentifică în fereastra Google, reluăm acțiunea cerută
    effect(() => {
      const logged = this.isLoggedIn();
      const needsReauth = this.reauthNeeded();
      const pending = this.pendingAction();
      if (logged && !needsReauth && pending) {
        this.pendingAction.set(null);
        if (pending === 'upload') {
          this.openUploadConfirm();
        } else if (pending === 'download') {
          this.openDownloadConfirm();
        }
      }
    });
  }

  openUploadConfirm(): Promise<void> {
    return this.openConfirm('upload');
  }

  openDownloadConfirm(): Promise<void> {
    return this.openConfirm('download');
  }

  private async openConfirm(action: 'upload' | 'download'): Promise<void> {
    if (this.fullPageLoading()) return;
    this.showUploadConfirm.set(false);
    this.showDownloadConfirm.set(false);
    this.driveFileDetected.set(null);
    this.driveChildren.set([]);
    this.selectedFromLocal.set(new Set());
    this.selectedFromDrive.set(new Set());
    this.uploadState.set('idle');
    this.downloadState.set('idle');
    this.lastMessage.set('');

    if (!this.isLoggedIn() || this.reauthNeeded()) {
      this.pendingAction.set(action);
      this.drive.login();
      return;
    }

    this.fullPageMessage.set(this.translate.instant('backup.messages.checkingExisting'));
    this.fullPageLoading.set(true);
    try {
      const data = await this.storage.loadDriveDataOnly();
      const driveChildren: Child[] = data?.children ?? [];
      this.driveChildren.set(driveChildren);
      this.selectedFromLocal.set(new Set(this.children().map(child => child.id)));
      this.selectedFromDrive.set(new Set(driveChildren.map(child => child.id)));
      this.driveFileDetected.set(data !== null);
      if (action === 'upload') this.showUploadConfirm.set(true);
      else this.showDownloadConfirm.set(true);
    } catch (error) {
      // Un eșec de citire nu înseamnă că backupul lipsește.
      (action === 'upload' ? this.uploadState : this.downloadState).set('error');
      this.reportError(error, 'verifyFailed');
    } finally {
      this.fullPageLoading.set(false);
      this.fullPageMessage.set('');
    }
  }

  private reportError(error: unknown, fallback: 'verifyFailed' | 'uploadFailed' | 'downloadFailed'): void {
    const key = error instanceof Error && error.message === 'AUTH_EXPIRED' ? 'sessionExpired' : fallback;
    const message = this.translate.instant(`backup.messages.${key}`);
    this.lastMessage.set(message);
    this.toast.error(message);
  }

  toggleLocal(childId: string): void {
    const selected = new Set(this.selectedFromLocal());
    if (selected.has(childId)) {
      selected.delete(childId);
    } else {
      selected.add(childId);
    }
    this.selectedFromLocal.set(selected);
  }

  toggleDrive(childId: string): void {
    const selected = new Set(this.selectedFromDrive());
    if (selected.has(childId)) {
      selected.delete(childId);
    } else {
      selected.add(childId);
    }
    this.selectedFromDrive.set(selected);
  }

  isLocalSelected(childId: string): boolean {
    return this.selectedFromLocal().has(childId);
  }

  isDriveSelected(childId: string): boolean {
    return this.selectedFromDrive().has(childId);
  }

  async uploadToDrive(): Promise<void> {
    if (!this.canUpload()) return;
    this.showUploadConfirm.set(false);
    this.fullPageMessage.set(this.translate.instant('backup.messages.uploading'));
    this.fullPageLoading.set(true);
    this.uploadState.set('running');
    this.lastMessage.set('');
    try {
      const localIds = Array.from(this.selectedFromLocal());
      const driveIds = Array.from(this.selectedFromDrive());
      
      const selectedIds = new Set([...localIds, ...driveIds]);
      const localData = this.storage.exportAllDataForDrive();
      // Recheck the file before combining records. A missing backup or changed set of
      // profiles requires a new confirmation, never a fallback to local data only.
      const driveData = this.driveFileDetected() ? await this.storage.loadDriveDataOnly() : null;
      if (this.driveFileDetected()) {
        const previousIds = new Set(this.driveChildren().map(child => child.id));
        if (!driveData?.children || driveData.children.length !== previousIds.size
          || driveData.children.some((child: Child) => !previousIds.has(child.id))) {
          throw new Error('DRIVE_BACKUP_CHANGED');
        }
      }

      const payload: any = { timestamp: new Date().toISOString(), children: [], vaccineDoneMap: {} };
      const childCollections = [
        'measurements', 'treatments', 'treatmentDoses', 'foods', 'childDiversificare', 'childTeeth',
        'feedings', 'sleeps', 'developments', 'diapers', 'temperatures', 'diaperChanges',
        'shiftHandoffs', 'pediatricVisits',
      ] as const;
      for (const key of childCollections) payload[key] = [];
      for (const childId of selectedIds) {
        const local = localIds.includes(childId) ? localData : null;
        const remote = driveIds.includes(childId) ? driveData : null;
        const localChild = local?.children.find((child: Child) => child.id === childId);
        const driveChild = remote?.children?.find((child: Child) => child.id === childId);
        if ((local && !localChild) || (remote && !driveChild)) throw new Error('MISSING_CHILD');
        const profile = localChild && driveChild && this.itemTimestamp(driveChild) > this.itemTimestamp(localChild)
          ? driveChild : localChild ?? driveChild;
        payload.children.push(profile);
        for (const key of childCollections) {
          payload[key].push(...this.mergeArrays(local?.[key] ?? [], remote?.[key], childId, key));
        }
        const localVaccines = local?.vaccineDoneMap?.[childId];
        const driveVaccines = remote?.vaccineDoneMap?.[childId];
        if (localVaccines || driveVaccines) {
          payload.vaccineDoneMap[childId] = this.mergeVaccines(localVaccines ?? [], driveVaccines ?? []);
        }
      }

      // New stock is shared. Keep it once alongside legacy child-specific lots.
      payload.diapers.push(...this.mergeArrays(localData.diapers ?? [], driveData?.diapers, 'global'));
      payload.medicines = this.mergeById(localData.medicines ?? [], driveData?.medicines ?? []);
      payload.formulas = this.mergeById(localData.formulas ?? [], driveData?.formulas ?? []);
      for (const key of ['diapers', 'formulas'] as const) {
        payload[key] = this.assignStock(payload[key], localData[key] ?? [], driveData?.[key] ?? [], localIds, driveIds);
      }
      payload.familyMembers = this.mergeById(localData.familyMembers || [], driveData?.familyMembers || []);
      payload.activeCaregiverId = localData.activeCaregiverId || driveData?.activeCaregiverId || null;
      payload.parentCare = {};
      for (const key of ['pumping', 'milk', 'episodes', 'symptoms', 'mother'] as const) {
        const localRows = (localData.parentCare?.[key] || []).filter((row: any) => key === 'mother' || localIds.includes(row.childId));
        const driveRows = (driveData?.parentCare?.[key] || []).filter((row: any) => key === 'mother' || driveIds.includes(row.childId));
        const merged = new Map<string, any>();
        for (const row of [...driveRows, ...localRows]) {
          const old = merged.get(row.id);
          if (!old || this.itemTimestamp(row) >= this.itemTimestamp(old)) merged.set(row.id, row);
        }
        payload.parentCare[key] = [...merged.values()];
      }
      
      await this.drive.syncToDrive(payload, this.driveFileDetected() === true);
      this.analytics.trackCoreAction('drive_backup_uploaded', 'backup');
      this.uploadState.set('success');
      this.lastMessage.set(this.translate.instant('backup.messages.uploaded'));
      this.toast.success(this.translate.instant('toasts.success.backupUploaded'));
    } catch (error) {
      this.uploadState.set('error');
      this.reportError(error, 'uploadFailed');
    } finally {
      this.fullPageLoading.set(false);
      this.fullPageMessage.set('');
    }
  }

  async downloadFromDrive(): Promise<void> {
    if (!this.canDownload()) return;
    this.showDownloadConfirm.set(false);
    this.downloadState.set('running');
    this.lastMessage.set('');
    this.fullPageMessage.set(this.translate.instant('backup.messages.downloading'));
    this.fullPageLoading.set(true);
    try {
      // Use only children selected from Drive in the modal
      const selectedIds = Array.from(this.selectedFromDrive());
      await this.storage.loadFromDriveFiltered(selectedIds);
      this.analytics.trackCoreAction('drive_backup_restored', 'backup');
      this.downloadState.set('success');
      this.lastMessage.set(this.translate.instant('backup.messages.downloaded'));
      this.toast.success(this.translate.instant('toasts.success.dataDownloaded'));
    } catch (error) {
      this.downloadState.set('error');
      this.reportError(error, 'downloadFailed');
    } finally {
      this.fullPageLoading.set(false);
      this.fullPageMessage.set('');
    }
  }

  private mergeVaccines(local: Vaccine[], remote: (Vaccine | string)[]): Vaccine[] {
    const merged = new Map<string, Vaccine>();
    for (const row of [...remote, ...local]) {
      const vaccine = typeof row === 'string' ? { vaccineId: row, dateAdministered: null } : row;
      if (!vaccine?.vaccineId) throw new Error('INVALID_DRIVE_BACKUP');
      // Keep an actual administration date even if the other copy only marks the dose done.
      if (vaccine.dateAdministered || !merged.get(vaccine.vaccineId)?.dateAdministered) {
        merged.set(vaccine.vaccineId, vaccine);
      }
    }
    return [...merged.values()];
  }

  private assignStock(
    lots: StockLot[], local: StockLot[], remote: StockLot[], localIds: string[], driveIds: string[],
  ): StockLot[] {
    // Lot quantities and child assignments may have been edited on different devices.
    // Choose at most one lot per child, using only the sources selected for that child.
    const available = new Set(lots.map(lot => lot.id));
    const assigned = new Map<string, StockLot>();
    for (const [source, ids] of [[remote, driveIds], [local, localIds]] as const) {
      for (const lot of source) {
        if (!available.has(lot.id)) continue;
        for (const childId of lot.usedBy ?? []) {
          if (!ids.includes(childId)) continue;
          const previous = assigned.get(childId);
          if (!previous || this.itemTimestamp(lot) >= this.itemTimestamp(previous)) {
            assigned.set(childId, lot);
          }
        }
      }
    }
    const ids = [...new Set([...localIds, ...driveIds])];
    return lots.map(lot => {
      const usedBy = ids.filter(id => assigned.get(id)?.id === lot.id);
      return lot.usedBy || usedBy.length ? { ...lot, usedBy } : lot;
    });
  }

  private mergeArrays(local: ChildRow[], remote: ChildRow[] = [], childId: string, collection = ''): ChildRow[] {
    const forChild = (row: ChildRow) => row.childId === childId;
    return this.mergeById(local.filter(forChild), remote.filter(forChild), row => {
      if (collection === 'childDiversificare') return row.childId;
      if (collection === 'developments' && row.milestoneId) return row.milestoneId;
      if (collection === 'childTeeth' && row.toothId) return row.toothId;
      return row.id;
    });
  }

  private mergeById<T extends { id?: string }>(
    local: T[], remote: T[], key: (row: T) => string | undefined = row => row.id,
  ): T[] {
    const merged = new Map<string, T>();
    for (const item of [...remote, ...local]) {
      const id = key(item);
      if (!id) throw new Error('INVALID_DRIVE_BACKUP');
      const current = merged.get(id);
      if (!current || this.itemTimestamp(item) >= this.itemTimestamp(current)) merged.set(id, item);
    }
    return [...merged.values()];
  }

  private itemTimestamp(item: object): number {
    const values = item as Record<string, unknown>;
    for (const key of ['updatedAt', 'lastModified', 'createdAt', 'scheduledAt', 'timestamp', 'date']) {
      const value = values[key];
      const time = value instanceof Date ? value.getTime() : Date.parse(String(value ?? ''));
      if (Number.isFinite(time)) return time;
    }
    return 0;
  }

  goBack(): void {
    this.router.navigate(['/']);
  }
}
