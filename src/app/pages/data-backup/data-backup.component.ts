import { Component, inject, signal, effect } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { GoogleDriveService } from '../../services/google-drive.service';
import { StorageService } from '../../services/storage.service';
import { ToastService } from '../../services/toast.service';
import { ModalService } from '../../services/modal.service';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { AnalyticsService } from '../../services/analytics.service';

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
  checkingDrive = signal(false);
  driveFileDetected = signal<boolean | null>(null);
  driveChildren = signal<any[]>([]);
  selectedChildrenForUpload = signal<Set<string>>(new Set());
  selectedChildrenForDownload = signal<Set<string>>(new Set());
  pendingAction = signal<'upload' | 'download' | null>(null);
  
  // Categories for upload modal
  childrenInBoth = signal<any[]>([]);
  childrenOnlyLocal = signal<any[]>([]);
  childrenOnlyDrive = signal<any[]>([]);
  selectedFromLocal = signal<Set<string>>(new Set());
  selectedFromDrive = signal<Set<string>>(new Set());
  
  fullPageLoading = signal(false);
  fullPageMessage = signal('');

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

  async openUploadConfirm(): Promise<void> {
    if (!this.isLoggedIn()) {
      this.pendingAction.set('upload');
      this.drive.login();
      return;
    }

    if (this.reauthNeeded()) {
      this.pendingAction.set('upload');
      this.drive.login();
      return;
    }

    this.checkingDrive.set(true);
    this.driveFileDetected.set(null);
    this.driveChildren.set([]);
    this.fullPageMessage.set(this.translate.instant('backup.messages.checkingExisting'));
    this.fullPageLoading.set(true);
    
    try {
      const data = await this.storage.loadDriveDataOnly();
      this.driveFileDetected.set(!!data);
      
      const localChildren = this.children();
      const driveChildren = data?.children || [];
      this.driveChildren.set(driveChildren);
      
      // Calculate categories
      const localIds = new Set(localChildren.map((c: any) => c.id));
      const driveIds = new Set(driveChildren.map((c: any) => c.id));
      
      const inBoth = localChildren.filter((c: any) => driveIds.has(c.id));
      const onlyLocal = localChildren.filter((c: any) => !driveIds.has(c.id));
      const onlyDrive = driveChildren.filter((c: any) => !localIds.has(c.id));
      
      this.childrenInBoth.set(inBoth);
      this.childrenOnlyLocal.set(onlyLocal);
      this.childrenOnlyDrive.set(onlyDrive);
      
      // Select all children by default (local and Drive)
      const allLocalIds = new Set(localChildren.map((c: any) => c.id as string));
      const allDriveIds = new Set(driveChildren.map((c: any) => c.id as string)) as Set<string>;
      this.selectedFromLocal.set(allLocalIds);
      this.selectedFromDrive.set(allDriveIds);
      
      this.lastMessage.set(!!data ? this.translate.instant('backup.messages.foundInDrive') : this.translate.instant('backup.messages.noneInDrive'));
    } catch (err: any) {
      this.driveFileDetected.set(false);
      this.driveChildren.set([]);
      this.childrenInBoth.set([]);
      this.childrenOnlyLocal.set(this.children());
      this.childrenOnlyDrive.set([]);
      // Select all local children by default (no Drive data available)
      const allLocalIds = new Set(this.children().map((c: any) => c.id));
      this.selectedFromLocal.set(allLocalIds);
      this.selectedFromDrive.set(new Set());
      this.lastMessage.set(err?.message || this.translate.instant('backup.messages.verifyFailed'));
    } finally {
      this.checkingDrive.set(false);
      this.fullPageLoading.set(false);
      this.fullPageMessage.set('');
      this.showUploadConfirm.set(true);
    }
  }

  async openDownloadConfirm(): Promise<void> {
    if (!this.isLoggedIn()) {
      this.pendingAction.set('download');
      this.drive.login();
      return;
    }

    if (this.reauthNeeded()) {
      this.pendingAction.set('download');
      this.drive.login();
      return;
    }

    this.checkingDrive.set(true);
    this.driveFileDetected.set(null);
    this.driveChildren.set([]);
    this.fullPageMessage.set(this.translate.instant('backup.messages.checkingExisting'));
    this.fullPageLoading.set(true);
    try {
      const localChildren = this.children();
      const data = await this.storage.loadDriveDataOnly();
      this.driveFileDetected.set(!!data);
      const driveChildren = data?.children || [];
      this.driveChildren.set(driveChildren);
      
      // Calculate categories
      const localIds = new Set(localChildren.map((c: any) => c.id));
      const driveIds = new Set(driveChildren.map((c: any) => c.id));
      
      const inBoth = localChildren.filter((c: any) => driveIds.has(c.id));
      const onlyLocal = localChildren.filter((c: any) => !driveIds.has(c.id));
      const onlyDrive = driveChildren.filter((c: any) => !localIds.has(c.id));
      
      this.childrenInBoth.set(inBoth);
      this.childrenOnlyLocal.set(onlyLocal);
      this.childrenOnlyDrive.set(onlyDrive);
      
      // Select all children by default (local and Drive)
      const allLocalIds = new Set(localChildren.map((c: any) => c.id as string));
      const allDriveIds = new Set(driveChildren.map((c: any) => c.id as string)) as Set<string>;
      this.selectedFromLocal.set(allLocalIds);
      this.selectedFromDrive.set(allDriveIds);
      
      this.lastMessage.set(!!data ? this.translate.instant('backup.messages.foundInDrive') : this.translate.instant('backup.messages.noneInDrive'));
    } catch (err: any) {
      this.driveFileDetected.set(false);
      this.driveChildren.set([]);
      this.childrenInBoth.set([]);
      this.childrenOnlyLocal.set(this.children());
      this.childrenOnlyDrive.set([]);
      // Select all local children by default (no Drive data available)
      const allLocalIds = new Set(this.children().map((c: any) => c.id as string));
      this.selectedFromLocal.set(allLocalIds);
      this.selectedFromDrive.set(new Set());
      this.lastMessage.set(err?.message || this.translate.instant('backup.messages.verifyFailed'));
    } finally {
      this.checkingDrive.set(false);
      this.fullPageLoading.set(false);
      this.fullPageMessage.set('');
      this.showDownloadConfirm.set(true);
    }
  }

  toggleChildForUpload(childId: string): void {
    const selected = new Set(this.selectedChildrenForUpload());
    if (selected.has(childId)) {
      selected.delete(childId);
    } else {
      selected.add(childId);
    }
    this.selectedChildrenForUpload.set(selected);
  }

  toggleChildForDownload(childId: string): void {
    const selected = new Set(this.selectedChildrenForDownload());
    if (selected.has(childId)) {
      selected.delete(childId);
    } else {
      selected.add(childId);
    }
    this.selectedChildrenForDownload.set(selected);
  }

  isChildSelectedForUpload(childId: string): boolean {
    return this.selectedChildrenForUpload().has(childId);
  }

  isChildSelectedForDownload(childId: string): boolean {
    return this.selectedChildrenForDownload().has(childId);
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
    this.showUploadConfirm.set(false);
    this.fullPageMessage.set(this.translate.instant('backup.messages.uploading'));
    this.fullPageLoading.set(true);
    this.uploadState.set('running');
    this.lastMessage.set('');
    try {
      const localIds = Array.from(this.selectedFromLocal());
      const driveIds = Array.from(this.selectedFromDrive());
      
      // Determine which children need merge (selected from both)
      const inBoth = new Set(this.childrenInBoth().map((c: any) => c.id));
      const mergeIds = localIds.filter(id => driveIds.includes(id) && inBoth.has(id));
      const onlyLocalIds = localIds.filter(id => !driveIds.includes(id));
      const onlyDriveIds = driveIds.filter(id => !localIds.includes(id));
      
      // Get local data
      const localData = this.storage.exportAllDataForDrive();
      
      // Get Drive data if needed
      let driveData: any = null;
      if (mergeIds.length > 0 || onlyDriveIds.length > 0) {
        driveData = await this.storage.loadDriveDataOnly();
      }
      
      // Build final payload
      const payload: any = { timestamp: new Date().toISOString() };
      
      payload.children = [];
      payload.measurements = [];
      payload.treatments = [];
      payload.treatmentDoses = [];
      payload.childDiversificare = [];
      payload.childTeeth = [];
      payload.feedings = [];
      payload.sleeps = [];
      payload.developments = [];
      payload.diapers = [];
      payload.vaccineDoneMap = {};
      payload.diaperChanges = [];
      payload.temperatures = [];
      payload.shiftHandoffs = [];
      payload.pediatricVisits = [];
      
      // Process children selected from both (merge)
      for (const childId of mergeIds) {
        const localChild = localData.children.find((c: any) => c.id === childId);
        const driveChild = driveData?.children?.find((c: any) => c.id === childId);
        payload.children.push(localChild || driveChild);
        
        payload.measurements.push(...this.mergeArrays(localData.measurements, driveData?.measurements, childId));
        payload.treatments.push(...this.mergeArrays(localData.treatments, driveData?.treatments, childId));
        payload.treatmentDoses.push(...this.mergeArrays(localData.treatmentDoses, driveData?.treatmentDoses, childId));
        payload.childDiversificare.push(...this.mergeArrays(localData.childDiversificare, driveData?.childDiversificare, childId));
        payload.childTeeth.push(...this.mergeArrays(localData.childTeeth, driveData?.childTeeth, childId));
        payload.feedings.push(...this.mergeArrays(localData.feedings, driveData?.feedings, childId));
        payload.sleeps.push(...this.mergeArrays(localData.sleeps, driveData?.sleeps, childId));
        payload.developments.push(...this.mergeArrays(localData.developments, driveData?.developments, childId));
        payload.diapers.push(...this.mergeArrays(localData.diapers, driveData?.diapers, childId));
        payload.temperatures.push(...this.mergeArrays(localData.temperatures, driveData?.temperatures, childId));
        payload.diaperChanges.push(...this.mergeArrays(localData.diaperChanges, driveData?.diaperChanges, childId));
        payload.shiftHandoffs.push(...this.mergeArrays(localData.shiftHandoffs || [], driveData?.shiftHandoffs, childId));
        payload.pediatricVisits.push(...this.mergeArrays(localData.pediatricVisits || [], driveData?.pediatricVisits, childId));
        
        if (localData.vaccineDoneMap[childId]) payload.vaccineDoneMap[childId] = localData.vaccineDoneMap[childId];
        else if (driveData?.vaccineDoneMap?.[childId]) payload.vaccineDoneMap[childId] = driveData.vaccineDoneMap[childId];
      }
      
      // Process children selected only from local
      for (const childId of onlyLocalIds) {
        const child = localData.children.find((c: any) => c.id === childId);
        if (child) payload.children.push(child);
        
        payload.measurements.push(...localData.measurements.filter((m: any) => m.childId === childId));
        payload.treatments.push(...localData.treatments.filter((t: any) => t.childId === childId));
        payload.treatmentDoses.push(...localData.treatmentDoses.filter((d: any) => d.childId === childId));
        payload.childDiversificare.push(...localData.childDiversificare.filter((cd: any) => cd.childId === childId));
        payload.childTeeth.push(...localData.childTeeth.filter((ct: any) => ct.childId === childId));
        payload.feedings.push(...localData.feedings.filter((f: any) => f.childId === childId));
        payload.sleeps.push(...localData.sleeps.filter((s: any) => s.childId === childId));
        payload.developments.push(...localData.developments.filter((d: any) => d.childId === childId));
        payload.diapers.push(...localData.diapers.filter((d: any) => d.childId === childId));
        payload.temperatures.push(...localData.temperatures.filter((t: any) => t.childId === childId));
        payload.diaperChanges.push(...localData.diaperChanges.filter((dc: any) => dc.childId === childId));
        payload.shiftHandoffs.push(...(localData.shiftHandoffs || []).filter((handoff: any) => handoff.childId === childId));
        payload.pediatricVisits.push(...(localData.pediatricVisits || []).filter((visit: any) => visit.childId === childId));
        
        if (localData.vaccineDoneMap[childId]) payload.vaccineDoneMap[childId] = localData.vaccineDoneMap[childId];
      }
      
      // Process children selected only from Drive
      if (driveData) {
        for (const childId of onlyDriveIds) {
          const child = driveData.children?.find((c: any) => c.id === childId);
          if (child) payload.children.push(child);
          
          if (driveData.measurements) payload.measurements.push(...driveData.measurements.filter((m: any) => m.childId === childId));
          if (driveData.treatments) payload.treatments.push(...driveData.treatments.filter((t: any) => t.childId === childId));
          if (driveData.treatmentDoses) payload.treatmentDoses.push(...driveData.treatmentDoses.filter((d: any) => d.childId === childId));
          if (driveData.childDiversificare) payload.childDiversificare.push(...driveData.childDiversificare.filter((cd: any) => cd.childId === childId));
          if (driveData.childTeeth) payload.childTeeth.push(...driveData.childTeeth.filter((ct: any) => ct.childId === childId));
          if (driveData.feedings) payload.feedings.push(...driveData.feedings.filter((f: any) => f.childId === childId));
          if (driveData.sleeps) payload.sleeps.push(...driveData.sleeps.filter((s: any) => s.childId === childId));
          if (driveData.developments) payload.developments.push(...driveData.developments.filter((d: any) => d.childId === childId));
          if (driveData.diapers) payload.diapers.push(...driveData.diapers.filter((d: any) => d.childId === childId));
          if (driveData.temperatures) payload.temperatures.push(...driveData.temperatures.filter((t: any) => t.childId === childId));
          if (driveData.diaperChanges) payload.diaperChanges.push(...driveData.diaperChanges.filter((dc: any) => dc.childId === childId));
          if (driveData.shiftHandoffs) payload.shiftHandoffs.push(...driveData.shiftHandoffs.filter((handoff: any) => handoff.childId === childId));
          if (driveData.pediatricVisits) payload.pediatricVisits.push(...driveData.pediatricVisits.filter((visit: any) => visit.childId === childId));
          
          if (driveData.vaccineDoneMap?.[childId]) payload.vaccineDoneMap[childId] = driveData.vaccineDoneMap[childId];
        }
      }
      
      // Add non-child-specific data
      payload.medicines = localData.medicines;
      payload.foods = localData.foods;
      payload.formulas = localData.formulas;
      payload.familyMembers = this.mergeById(localData.familyMembers || [], driveData?.familyMembers || []);
      payload.activeCaregiverId = localData.activeCaregiverId || driveData?.activeCaregiverId || null;
      
      await this.drive.syncToDrive(payload);
      this.analytics.trackCoreAction('drive_backup_uploaded', 'backup');
      this.uploadState.set('success');
      this.lastMessage.set(this.translate.instant('backup.messages.uploaded'));
      this.toast.success(this.translate.instant('toasts.success.backupUploaded'));
    } catch (err: any) {
      this.uploadState.set('error');
      this.lastMessage.set(err?.message || this.translate.instant('backup.messages.uploadFailed'));
      this.toast.error(this.translate.instant('toasts.error.uploadFailed'));
    }
    this.fullPageLoading.set(false);
    this.fullPageMessage.set('');
  }

  async downloadFromDrive(): Promise<void> {
    if (!this.isLoggedIn()) {
      this.toast.warning(this.translate.instant('toasts.warning.connectGoogleDrive'));
      this.drive.login();
      return;
    }

    if (this.reauthNeeded()) {
      this.toast.warning(this.translate.instant('toasts.warning.reauthGoogleDrive'));
      this.drive.login();
      return;
    }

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
    } catch (err: any) {
      this.downloadState.set('error');
      const msg = err?.message === 'AUTH_EXPIRED'
        ? this.translate.instant('backup.messages.sessionExpired')
        : (err?.message || this.translate.instant('backup.messages.downloadFailed'));
      this.lastMessage.set(msg);
      this.toast.error(msg);
    }
    this.showDownloadConfirm.set(false);
    this.fullPageLoading.set(false);
    this.fullPageMessage.set('');
  }

  private mergeArrays(localArray: any[], driveArray: any[] | undefined, childId: string): any[] {
    if (!driveArray) return localArray.filter((item: any) => item.childId === childId);
    
    const local = localArray.filter((item: any) => item.childId === childId);
    const drive = driveArray.filter((item: any) => item.childId === childId);
    
    // Combine and deduplicate by id, keeping most recent
    const map = new Map();
    
    for (const item of drive) {
      map.set(item.id, item);
    }
    
    for (const item of local) {
      const existing = map.get(item.id);
      if (!existing) {
        map.set(item.id, item);
      } else {
        // Keep most recent (compare timestamps if available)
        const localTime = this.itemTimestamp(item);
        const driveTime = this.itemTimestamp(existing);
        if (localTime >= driveTime) {
          map.set(item.id, item);
        }
      }
    }
    
    return Array.from(map.values());
  }

  private mergeById(localArray: any[], driveArray: any[]): any[] {
    const merged = new Map<string, any>();
    for (const item of [...driveArray, ...localArray]) {
      if (item?.id) merged.set(item.id, item);
    }
    return Array.from(merged.values());
  }

  private itemTimestamp(item: any): number {
    return new Date(
      item.updatedAt ||
      item.lastModified ||
      item.createdAt ||
      item.scheduledAt ||
      item.timestamp ||
      item.date ||
      0,
    ).getTime();
  }

  goBack(): void {
    this.router.navigate(['/']);
  }
}
