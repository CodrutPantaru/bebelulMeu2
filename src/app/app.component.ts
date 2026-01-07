import { Component, signal, inject, OnInit, OnDestroy, effect } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ModalService } from './services/modal.service';
import { StorageService } from './services/storage.service';
import { GoogleDriveService } from './services/google-drive.service';
import { MeasurementService } from './services/measurement.service';
import { MedicineService } from './services/medicine.service';
import { DiaperService } from './services/diaper.service';
import { DiversificareService } from './services/diversificare.service';
import { TeethingService } from './services/teething.service';
import { FeedingService } from './services/feeding.service';
import { FormulaService } from './services/formula.service';
import { SleepService } from './services/sleep.service';
import { DevelopmentService } from './services/development.service';
import { AuthService } from './services/auth.service';
import { PwaService } from './services/pwa.service';
import { ToastContainerComponent } from './components/toast-container/toast-container.component';
import { InstallModalComponent } from './components/install-modal/install-modal.component';
import { ModalLayoutComponent } from './components/shared/modal-layout/modal-layout.component';
import { Child } from './models/child.model';
import { Measurement } from './models/measurement.model';
import { Medicine } from './models/medicine.model';
import { Diaper } from './models/diaper.model';
import { FoodItem, ChildDiversificare } from './models/diversificare.model';
import { ChildTooth } from './models/tooth.model';
import { FeedingEntry } from './models/feeding.model';
import { FormulaStock } from './models/formula.model';
import { SleepEntry } from './models/sleep.model';
import { ChildMilestone } from './models/development.model';
import { Treatment, TreatmentDose } from './models/treatment.model';
import { filter, Subscription } from 'rxjs';
import { TreatmentService } from './services/treatment.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommonModule, FormsModule, ToastContainerComponent, InstallModalComponent, ModalLayoutComponent],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class AppComponent implements OnInit, OnDestroy {
  protected readonly title = signal('Bebelul Meu');
  modal = inject(ModalService);
  storage = inject(StorageService);
  googleDrive = inject(GoogleDriveService);
  pwa = inject(PwaService);
  measurementService = inject(MeasurementService);
  medicineService = inject(MedicineService);
  diaperService = inject(DiaperService);
  diversificareService = inject(DiversificareService);
  teethingService = inject(TeethingService);
  feedingService = inject(FeedingService);
  formulaService = inject(FormulaService);
  sleepService = inject(SleepService);
  developmentService = inject(DevelopmentService);
  treatmentService = inject(TreatmentService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  protected auth = inject(AuthService);
  private routerSub: Subscription | null = null;

  newName = '';
  newBirthDate = '';
  newSex: 'male' | 'female' = 'male';

  driveChildren = signal<Child[]>([]);
  driveMeasurements = signal<Measurement[]>([]);
  driveVaccineDoneMap = signal<Record<string, string[]>>({});
  driveActiveChildId = signal<string | null>(null);
  driveMedicines = signal<Medicine[]>([]);
  driveDiapers = signal<Diaper[]>([]);
  driveFoods = signal<FoodItem[]>([]);
  driveChildDiversificare = signal<ChildDiversificare[]>([]);
  driveChildTeeth = signal<ChildTooth[]>([]);
  driveFeedings = signal<FeedingEntry[]>([]);
  driveFormulas = signal<FormulaStock[]>([]);
  driveSleeps = signal<SleepEntry[]>([]);
  driveDevelopments = signal<ChildMilestone[]>([]);
  driveSummary = signal<{ local: any; drive: any } | null>(null);
  syncPromptDismissed = signal<boolean>(false);
  driveData = signal<any | null>(null);
  syncFetchInProgress = signal<boolean>(false);
  syncFetchError = signal<string | null>(null);
  showLocalOverwriteConfirm = signal<boolean>(false);
  private readonly driveReminderKey = 'drive_reminder_last_seen_v1';
  private readonly syncPromptDismissedKey = 'sync_prompt_dismissed_v1';
  private readonly driveReminderIntervalMs = 24 * 60 * 60 * 1000; // 24h
  private driveReminderEffect = effect(() => {
    // Wait for Drive service to initialize its restored state
    if (!this.googleDrive.initialized()) {
      return;
    }
    const logged = this.googleDrive.isLoggedIn();
    if (!logged) {
      this.driveData.set(null);
      this.driveSummary.set(null);
      this.showDriveReminderIfNeeded();
    } else {
      this.modal.closeDriveReminder();
    }
  });
  
  // Banner state
  dismissedSyncBanner = signal<boolean>(false);
  private readonly syncBannerDismissedKey = 'sync_banner_dismissed_v1';
  
  dismissSyncBanner() {
    this.dismissedSyncBanner.set(true);
    localStorage.setItem(this.syncBannerDismissedKey, 'true');
  }
  private syncPromptEffect = effect(() => {
    // Wait for Drive service to initialize its restored state
    if (!this.googleDrive.initialized()) {
      return;
    }
    const logged = this.googleDrive.isLoggedIn();
    const syncModalOpen = this.modal.modalState().syncMode;
    const reauthNeeded = this.googleDrive.reauthNeeded();
    if (!logged || syncModalOpen || this.syncPromptDismissed() || reauthNeeded) {
      return;
    }

    const summary = this.driveSummary();
    // If we don't have a summary yet and not currently fetching, start a preview fetch
    if (!summary) {
      if (!this.syncFetchInProgress()) {
        this.fetchDrivePreview();
      }
      return;
    }

    const localTs = summary?.local?.lastUpdated ?? null;
    const driveTs = summary?.drive?.lastUpdated ?? null;
    const shouldPrompt = !localTs || !driveTs || localTs !== driveTs;
    if (shouldPrompt) {
      this.modal.openSyncMode();
    }
  });

  private driveDataListener = (event: any) => {
    const detail = event.detail || {};
    this.driveChildren.set(detail.children || []);
    this.driveMeasurements.set((detail.measurements || []).map((m: any) => ({ ...m, date: new Date(m.date) })));
    this.driveVaccineDoneMap.set(detail.vaccineDoneMap || {});
    this.driveActiveChildId.set(detail.activeChildId || null);
    this.driveMedicines.set(detail.medicines || []);
    this.driveDiapers.set(detail.diapers || []);
    this.driveFoods.set(detail.foods || []);
    this.driveChildDiversificare.set(detail.childDiversificare || []);
    this.driveChildTeeth.set(detail.childTeeth || []);
    this.driveFeedings.set(detail.feedings || []);
    this.driveFormulas.set(detail.formulas || []);
    this.driveSleeps.set(detail.sleeps || []);
    this.driveDevelopments.set(detail.developments || []);

    const localHasData =
      this.storage.children().length > 0 ||
      this.measurementService.getAllMeasurements()().length > 0 ||
      Object.keys(this.getLocalVaccines()).length > 0 ||
      this.medicineService.getAll()().length > 0 ||
      this.diaperService.allDiapers().length > 0 ||
      this.feedingService.exportData().length > 0 ||
      this.formulaService.exportData().length > 0;

    if (localHasData) {
      // Auto-merge când există și date locale și pe Drive
      this.applySyncChoice('merge');
    } else {
      // Auto-import când nu există date locale
      this.applySyncChoice('drive');
    }
  };

  private driveSummaryListener = (event: any) => {
    this.driveSummary.set(event.detail || null);
  };

  ngOnInit() {
    // Restore sync prompt dismissed state from localStorage
    const dismissed = localStorage.getItem(this.syncPromptDismissedKey);
    if (dismissed === 'true') {
      this.syncPromptDismissed.set(true);
    }
    
    // Restore banner dismissed state
    const bannerDismissed = localStorage.getItem(this.syncBannerDismissedKey);
    if (bannerDismissed === 'true') {
      this.dismissedSyncBanner.set(true);
    }

    // Set default birth date to today
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    this.newBirthDate = `${year}-${month}-${day}`;

    // Check if user just returned from Stripe checkout
    this.checkUpgradeStatus();

    window.addEventListener('driveSyncData', this.driveDataListener);
    window.addEventListener('driveDataSummary', this.driveSummaryListener);
      // Fallback: re-check after initial render in case signals were not ready
      setTimeout(() => {
        if (!this.googleDrive.isLoggedIn()) {
          this.showDriveReminderIfNeeded();
        }
      }, 500);

    // Prompt to keep data safe in Drive if not logged in
    this.showDriveReminderIfNeeded();

    // Scroll to top on every route change
    this.routerSub = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
  }

  private showDriveReminderIfNeeded() {
    const lastSeen = Number(localStorage.getItem(this.driveReminderKey) || '0');
    const now = Date.now();
    const shouldShow = !this.googleDrive.isLoggedIn() && now - lastSeen > this.driveReminderIntervalMs;

    if (shouldShow) {
      this.modal.openDriveReminder();
    }
  }

  private markDriveReminderSeen() {
    localStorage.setItem(this.driveReminderKey, Date.now().toString());
  }

  private async fetchDrivePreview() {
    this.syncFetchError.set(null);
    this.syncFetchInProgress.set(true);
    try {
      const data = await this.storage.loadDriveDataOnly();
      this.driveData.set(data);
      this.buildDriveSummary(data);
    } catch (err: any) {
      // Detectare eroare de autentificare
      if (err?.message === 'AUTH_EXPIRED' || err?.message?.includes('401') || err?.message?.includes('Unauthorized')) {
        this.syncFetchError.set('Sesiunea Google a expirat. Reîmprospătează pagina și relogează-te.');
        this.modal.closeSyncMode();
      } else {
        this.syncFetchError.set('Nu am putut încărca datele din Drive. Încearcă din nou.');
      }
    } finally {
      this.syncFetchInProgress.set(false);
    }
  }

  connectGoogleDriveFromReminder() {
    this.markDriveReminderSeen();
    this.modal.closeDriveReminder();
    this.googleDrive.login();
  }

  snoozeDriveReminder() {
    this.markDriveReminderSeen();
    this.modal.closeDriveReminder();
  }

  private buildDriveSummary(data: any) {
    if (!data) {
      this.driveSummary.set(null);
      return;
    }
    const localSummary = {
      children: this.storage.children().length,
      measurements: this.measurementService.getAllMeasurements()().length,
      vaccines: Object.keys(this.storage.vaccineDoneMap()).length,
      medicines: this.medicineService.getAll()().length,
      treatments: this.treatmentService.allTreatments().length,
      treatmentDoses: this.treatmentService.allDoses().length,
      diapers: this.diaperService.allDiapers().length,
      foods: this.diversificareService.getFoods()().length,
      childDiversificare: this.diversificareService.getChildDiversificare()().length,
      childTeeth: this.teethingService.exportData().length,
      feedings: this.feedingService.exportData().length,
      formulas: this.formulaService.exportData().length,
      sleeps: this.sleepService.exportData().length,
      developments: this.developmentService.exportData().length,
      lastUpdated: this.latestTimestampFromArrays(
        this.storage.children(),
        this.measurementService.getAllMeasurements()(),
        this.medicineService.getAll()(),
        this.treatmentService.allTreatments(),
        this.treatmentService.allDoses(),
        this.diaperService.allDiapers(),
        this.diversificareService.getFoods()(),
        this.diversificareService.getChildDiversificare()(),
        this.teethingService.exportData(),
        this.feedingService.exportData(),
        this.formulaService.exportData(),
        this.sleepService.exportData(),
        this.developmentService.exportData()
      )
    };

    const driveSummary = {
      children: (data.children || []).length,
      measurements: (data.measurements || []).length,
      vaccines: data.vaccineDoneMap ? Object.keys(data.vaccineDoneMap).length : 0,
      medicines: (data.medicines || []).length,
      treatments: (data.treatments || []).length,
      treatmentDoses: (data.treatmentDoses || []).length,
      diapers: (data.diapers || []).length,
      foods: (data.foods || []).length,
      childDiversificare: (data.childDiversificare || []).length,
      childTeeth: (data.childTeeth || []).length,
      feedings: (data.feedings || []).length,
      formulas: (data.formulas || []).length,
      sleeps: (data.sleeps || []).length,
      developments: (data.developments || []).length,
      lastUpdated: this.latestTimestampFromArrays(
        data.children || [],
        data.measurements || [],
        data.medicines || [],
        data.treatments || [],
        data.treatmentDoses || [],
        data.diapers || [],
        data.foods || [],
        data.childDiversificare || [],
        data.childTeeth || [],
        data.feedings || [],
        data.formulas || [],
        data.sleeps || [],
        data.developments || []
      )
    };

    this.driveSummary.set({ local: localSummary, drive: driveSummary });
  }

  private latestTimestampFromArrays(...arrays: any[][]): string | null {
    let latest = 0;
    arrays.forEach(arr => {
      arr.forEach(item => {
        const ts = this.extractTimestamp(item);
        if (ts && ts > latest) {
          latest = ts;
        }
      });
    });
    return latest > 0 ? new Date(latest).toISOString() : null;
  }

  private extractTimestamp(item: any): number | null {
    if (!item) return null;
    const candidate = item.lastModified || item.updatedAt || item.completedAt || item.takenAt || item.date || item.createdAt || item.id;
    const ts = candidate ? new Date(candidate).getTime() : NaN;
    return Number.isFinite(ts) ? ts : null;
  }

  ngOnDestroy() {
    window.removeEventListener('driveSyncData', this.driveDataListener);
    window.removeEventListener('driveDataSummary', this.driveSummaryListener);
    if (this.routerSub) {
      this.routerSub.unsubscribe();
      this.routerSub = null;
    }
  }

  addChild() {
    if (this.newName && this.newBirthDate && this.newSex) {
      const child: Child = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2),
        name: this.newName,
        birthDate: this.newBirthDate,
        sex: this.newSex,
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString()
      };
      this.storage.addChild(child);
      this.storage.setActiveChild(child.id);
      this.modal.closeAddChild();
      this.newName = '';
      this.newBirthDate = '';
      this.newSex = 'male';
    }
  }

  confirmLocalOverwrite() {
    this.showLocalOverwriteConfirm.set(true);
  }

  cancelLocalOverwrite() {
    this.showLocalOverwriteConfirm.set(false);
  }

  proceedWithLocalOverwrite() {
    this.showLocalOverwriteConfirm.set(false);
    this.applySyncChoice('local');
  }

  applySyncChoice(choice: 'drive' | 'local' | 'merge') {
    const driveData = this.driveData();

    // Protejează împotriva acțiunilor înainte ca datele din Drive să fie încărcate
    if (choice !== 'local' && (this.syncFetchInProgress() || !driveData)) {
      this.syncFetchError.set('Așteaptă să se încarce datele din Drive.');
      return;
    }
    const driveChildren = driveData?.children ?? [];
    const driveMeasurements = driveData?.measurements ?? [];
    const driveVaccines = driveData?.vaccineDoneMap ?? {};
    const driveMedicines = driveData?.medicines ?? [];
    const driveDiapers = driveData?.diapers ?? [];
    const driveActive = driveData?.activeChildId ?? null;
    const driveFoods = driveData?.foods ?? [];
    const driveChildDiversificare = driveData?.childDiversificare ?? [];
    const driveChildTeeth = driveData?.childTeeth ?? [];
    const driveFeedings = driveData?.feedings ?? [];
    const driveFormulas = driveData?.formulas ?? [];
    const driveSleeps = driveData?.sleeps ?? [];
    const driveDevelopments = driveData?.developments ?? [];
    const driveTreatments = driveData?.treatments ?? [];
    const driveTreatmentDoses = driveData?.treatmentDoses ?? [];

    const localChildren = this.storage.children();
    const localMeasurements = this.measurementService.getAllMeasurements()();
    const localVaccines = this.getLocalVaccines();
    const localMedicines = this.medicineService.getAll()();
    const localDiapers = this.diaperService.allDiapers();
    const localFoods = this.diversificareService.getFoods()();
    const localChildDiversificare = this.diversificareService.getChildDiversificare()();
    const localChildTeeth = this.teethingService.exportData();
    const localFeedings = this.feedingService.exportData();
    const localFormulas = this.formulaService.exportData();
    const localSleeps = this.sleepService.exportData();
    const localDevelopments = this.developmentService.exportData();
    const localTreatments = this.treatmentService.allTreatments();
    const localTreatmentDoses = this.treatmentService.allDoses();
    const localActive = this.storage.activeChildId();

    if (choice === 'drive') {
      this.persistSyncResult(
        driveChildren,
        driveMeasurements,
        driveVaccines,
        driveMedicines,
        driveDiapers,
        driveFoods,
        driveChildDiversificare,
        driveChildTeeth,
        driveFormulas,
        driveFeedings,
        driveSleeps,
        driveDevelopments,
        driveTreatments,
        driveTreatmentDoses,
        driveActive ?? driveChildren[0]?.id ?? null
      );
      this.syncPromptDismissed.set(true);
      localStorage.setItem(this.syncPromptDismissedKey, 'true');
      this.modal.closeSyncMode();
      return;
    }

    if (choice === 'local') {
      this.persistSyncResult(
        localChildren,
        localMeasurements,
        localVaccines,
        localMedicines,
        localDiapers,
        localFoods,
        localChildDiversificare,
        localChildTeeth,
        localFormulas,
        localFeedings,
        localSleeps,
        localDevelopments,
        localTreatments,
        localTreatmentDoses,
        localActive ?? localChildren[0]?.id ?? null
      );
      this.syncPromptDismissed.set(true);
      localStorage.setItem(this.syncPromptDismissedKey, 'true');
      this.modal.closeSyncMode();
      return;
    }

    // merge by latest child.lastModified
    const { mergedChildren, winnerByChild } = this.mergeChildrenByRecency(localChildren, driveChildren);

    // Merge measurements by each item's lastModified
    const mergedMeasurements = this.mergeMeasurementsByRecency(localMeasurements, driveMeasurements);

    // Merge vaccines by each item's lastModified
    const mergedVaccines = this.mergeVaccinesByRecency(localVaccines, driveVaccines);

    // Merge medicines by each item's lastModified
    const mergedMedicines = this.mergeMedicinesByRecency(localMedicines, driveMedicines);

    // Merge diapers by each item's lastModified
    const mergedDiapers = this.mergeDiapersByRecency(localDiapers, driveDiapers);

    // Merge foods by each item's lastModified
    const mergedFoods = this.mergeFoodsByRecency(localFoods, driveFoods);

    // Merge child diversificare by each item's lastModified
    const mergedChildDiversificare = this.mergeDiversificareByRecency(localChildDiversificare, driveChildDiversificare);

    // Merge teeth by each item's lastModified
    const mergedChildTeeth = this.mergeTeethByRecency(localChildTeeth, driveChildTeeth);

    // Merge formulas by each item's lastModified
    const mergedFormulas = this.mergeFormulasByRecency(localFormulas, driveFormulas);

    // Merge feedings by each item's lastModified
    const mergedFeedings = this.mergeFeedingsByRecency(localFeedings, driveFeedings);

    // Merge sleeps by each item's createdAt
    const mergedSleeps = this.mergeSleepsByRecency(localSleeps, driveSleeps);

    // Merge developments by each item's completedAt
    const mergedDevelopments = this.mergeDevelopmentsByRecency(localDevelopments, driveDevelopments);

    const mergedTreatments = this.mergeTreatmentsByRecency(localTreatments, driveTreatments);
    const mergedTreatmentDoses = this.mergeTreatmentDosesByRecency(localTreatmentDoses, driveTreatmentDoses);

    const mergedActive = localActive || driveActive || (mergedChildren[0]?.id ?? null);
    this.persistSyncResult(
      mergedChildren,
      mergedMeasurements,
      mergedVaccines,
      mergedMedicines,
      mergedDiapers,
      mergedFoods,
      mergedChildDiversificare,
      mergedChildTeeth,
      mergedFormulas,
      mergedFeedings,
      mergedSleeps,
      mergedDevelopments,
      mergedTreatments,
      mergedTreatmentDoses,
      mergedActive
    );
    this.syncPromptDismissed.set(true);
    localStorage.setItem(this.syncPromptDismissedKey, 'true');
    this.modal.closeSyncMode();
  }

  private mergeChildrenByRecency(localChildren: Child[], driveChildren: Child[]) {
    const mergedChildren: Child[] = [];
    const winnerByChild: Record<string, 'local' | 'drive'> = {};
    const ids = new Set<string>([...localChildren.map(c => c.id), ...driveChildren.map(c => c.id)]);

    ids.forEach(id => {
      const localChild = localChildren.find(c => c.id === id);
      const driveChild = driveChildren.find(c => c.id === id);

      if (localChild && !driveChild) {
        mergedChildren.push(localChild);
        winnerByChild[id] = 'local';
        return;
      }
      if (!localChild && driveChild) {
        mergedChildren.push(driveChild);
        winnerByChild[id] = 'drive';
        return;
      }
      if (localChild && driveChild) {
        const localTs = new Date(localChild.lastModified || localChild.createdAt).getTime();
        const driveTs = new Date(driveChild.lastModified || driveChild.createdAt).getTime();
        if (driveTs > localTs) {
          mergedChildren.push(driveChild);
          winnerByChild[id] = 'drive';
        } else {
          mergedChildren.push(localChild);
          winnerByChild[id] = 'local';
        }
      }
    });

    return { mergedChildren, winnerByChild };
  }

  private persistSyncResult(children: Child[], measurements: Measurement[], vaccines: Record<string, string[]>, medicines: Medicine[], diapers: Diaper[], foods: FoodItem[], childDiversificare: ChildDiversificare[], childTeeth: ChildTooth[], formulas: FormulaStock[], feedings: FeedingEntry[], sleeps: SleepEntry[], developments: ChildMilestone[], treatments: Treatment[], treatmentDoses: TreatmentDose[], activeChildId: string | null) {
    this.storage.saveChildren(children);
    this.measurementService.setMeasurementsFromDrive(measurements);
    this.storage.saveVaccineDoneMap(vaccines);
    this.medicineService.setMedicinesFromDrive(medicines);
    this.diaperService.setDiapersFromDrive(diapers);
    this.diversificareService.setFoodsFromDrive(foods);
    this.diversificareService.setChildDiversificareFromDrive(childDiversificare);
    this.teethingService.importData(childTeeth);
    this.formulaService.setFormulaFromDrive(formulas);
    this.feedingService.setFeedingsFromDrive(feedings);
    this.sleepService.setFromDrive(sleeps);
    this.developmentService.importData(developments);
    this.treatmentService.setTreatmentsFromDrive(treatments);
    this.treatmentService.setDosesFromDrive(treatmentDoses);
    if (activeChildId) {
      this.storage.setActiveChild(activeChildId);
    }
    this.googleDrive.syncMode.set('sync');
    this.modal.closeSyncMode();
  }

  private mergeMedicinesByRecency(localMeds: Medicine[], driveMeds: Medicine[]) {
    const byId = new Map<string, Medicine>();
    const all = [...localMeds, ...driveMeds];
    all.forEach(med => {
      const existing = byId.get(med.id);
      if (!existing) {
        byId.set(med.id, med);
        return;
      }
      const currentTs = new Date(existing.lastModified || existing.openedAt).getTime();
      const incomingTs = new Date(med.lastModified || med.openedAt).getTime();
      if (incomingTs > currentTs) {
        byId.set(med.id, med);
      }
    });
    return Array.from(byId.values());
  }

  private mergeTreatmentsByRecency(local: Treatment[], drive: Treatment[]) {
    const byId = new Map<string, Treatment>();
    [...local, ...drive].forEach(item => {
      const existing = byId.get(item.id);
      if (!existing) {
        byId.set(item.id, item);
        return;
      }
      const currentTs = new Date(existing.lastModified || existing.createdAt).getTime();
      const incomingTs = new Date(item.lastModified || item.createdAt).getTime();
      if (incomingTs > currentTs) {
        byId.set(item.id, item);
      }
    });
    return Array.from(byId.values());
  }

  private mergeTreatmentDosesByRecency(local: TreatmentDose[], drive: TreatmentDose[]) {
    const byId = new Map<string, TreatmentDose>();
    [...local, ...drive].forEach(item => {
      const existing = byId.get(item.id);
      if (!existing) {
        byId.set(item.id, item);
        return;
      }
      const currentTs = new Date(existing.createdAt).getTime();
      const incomingTs = new Date(item.createdAt).getTime();
      if (incomingTs > currentTs) {
        byId.set(item.id, item);
      }
    });
    return Array.from(byId.values());
  }

  private mergeFormulasByRecency(local: FormulaStock[], drive: FormulaStock[]) {
    const byId = new Map<string, FormulaStock>();
    const all = [...local, ...drive];
    all.forEach(item => {
      const existing = byId.get(item.id);
      if (!existing) {
        byId.set(item.id, item);
        return;
      }
      const existingTs = new Date(existing.lastModified || existing.lastRestockDate || existing.id).getTime();
      const currentTs = new Date(item.lastModified || item.lastRestockDate || item.id).getTime();
      if (currentTs > existingTs) {
        byId.set(item.id, item);
      }
    });
    return Array.from(byId.values());
  }

  private getLocalVaccines(): Record<string, string[]> {
    try {
      return JSON.parse(localStorage.getItem('vaccines_done_by_child') || '{}');
    } catch {
      return {};
    }
  }

  private async checkUpgradeStatus() {
    const params = new URLSearchParams(window.location.search);
    if (params.has('upgraded')) {
      // Remove the query param
      this.router.navigate([], { 
        queryParams: { upgraded: null },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });

      // Webhook se déclanșează asincron, deci facem polling
      let isPro = false;
      let retries = 0;
      const maxRetries = 20; // 20 seconds max

      while (!isPro && retries < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
        await this.auth.refreshSession();
        isPro = this.auth.isPro();
        retries++;
      }

      // Show success modal if Pro
      if (isPro) {
        this.modal.openProSuccess();
      }
    }
  }

  private mergeMeasurementsByRecency(localMeasurements: Measurement[], driveMeasurements: Measurement[]): Measurement[] {
    const byId = new Map<string, Measurement>();
    const all = [...localMeasurements, ...driveMeasurements];
    all.forEach(measurement => {
      const existing = byId.get(measurement.id);
      if (!existing) {
        byId.set(measurement.id, measurement);
        return;
      }
      const existingTs = new Date(existing.date || 0).getTime();
      const newTs = new Date(measurement.date || 0).getTime();
      if (newTs > existingTs) {
        byId.set(measurement.id, measurement);
      }
    });
    return Array.from(byId.values());
  }

  private mergeVaccinesByRecency(localVaccines: Record<string, string[]>, driveVaccines: Record<string, string[]>): Record<string, string[]> {
    // Vaccines are just arrays of vaccine IDs per child, so we keep the union
    const result: Record<string, string[]> = { ...localVaccines };
    Object.keys(driveVaccines).forEach(childId => {
      const localVaccineIds = new Set(result[childId] || []);
      const driveVaccineIds = new Set(driveVaccines[childId] || []);
      result[childId] = Array.from(new Set([...localVaccineIds, ...driveVaccineIds]));
    });
    return result;
  }

  private mergeDiapersByRecency(localDiapers: Diaper[], driveDiapers: Diaper[]): Diaper[] {
    const byId = new Map<string, Diaper>();
    const all = [...localDiapers, ...driveDiapers];
    all.forEach(diaper => {
      const existing = byId.get(diaper.id);
      if (!existing) {
        byId.set(diaper.id, diaper);
        return;
      }
      const existingTs = new Date(existing.lastModified || 0).getTime();
      const newTs = new Date(diaper.lastModified || 0).getTime();
      if (newTs > existingTs) {
        byId.set(diaper.id, diaper);
      }
    });
    return Array.from(byId.values());
  }

  private mergeFoodsByRecency(localFoods: FoodItem[], driveFoods: FoodItem[]): FoodItem[] {
    const byId = new Map<string, FoodItem>();
    const all = [...localFoods, ...driveFoods];
    all.forEach(food => {
      const existing = byId.get(food.id);
      if (!existing) {
        byId.set(food.id, food);
        return;
      }
      const existingTs = new Date(existing.lastModified || 0).getTime();
      const newTs = new Date(food.lastModified || 0).getTime();
      if (newTs > existingTs) {
        byId.set(food.id, food);
      }
    });
    return Array.from(byId.values());
  }

  private mergeDiversificareByRecency(localDiversificare: ChildDiversificare[], driveDiversificare: ChildDiversificare[]): ChildDiversificare[] {
    const byId = new Map<string, ChildDiversificare>();
    const all = [...localDiversificare, ...driveDiversificare];
    all.forEach(div => {
      const existing = byId.get(div.childId);
      if (!existing) {
        byId.set(div.childId, div);
        return;
      }
      const existingTs = new Date(existing.lastModified || 0).getTime();
      const newTs = new Date(div.lastModified || 0).getTime();
      if (newTs > existingTs) {
        byId.set(div.childId, div);
      }
    });
    return Array.from(byId.values());
  }

  private mergeTeethByRecency(localTeeth: ChildTooth[], driveTeeth: ChildTooth[]): ChildTooth[] {
    const byId = new Map<string, ChildTooth>();
    const all = [...localTeeth, ...driveTeeth];
    all.forEach(tooth => {
      const existing = byId.get(tooth.id);
      if (!existing) {
        byId.set(tooth.id, tooth);
        return;
      }
      const existingTs = new Date(existing.lastModified || existing.createdAt || 0).getTime();
      const newTs = new Date(tooth.lastModified || tooth.createdAt || 0).getTime();
      if (newTs > existingTs) {
        byId.set(tooth.id, tooth);
      }
    });
    return Array.from(byId.values());
  }

  private mergeFeedingsByRecency(localFeedings: FeedingEntry[], driveFeedings: FeedingEntry[]): FeedingEntry[] {
    const byId = new Map<string, FeedingEntry>();
    const all = [...localFeedings, ...driveFeedings];
    all.forEach(feeding => {
      const existing = byId.get(feeding.id);
      if (!existing) {
        byId.set(feeding.id, feeding);
        return;
      }
      const existingTs = new Date(existing.timestamp || 0).getTime();
      const newTs = new Date(feeding.timestamp || 0).getTime();
      if (newTs > existingTs) {
        byId.set(feeding.id, feeding);
      }
    });
    return Array.from(byId.values());
  }

  private mergeSleepsByRecency(localSleeps: SleepEntry[], driveSleeps: SleepEntry[]): SleepEntry[] {
    const byId = new Map<string, SleepEntry>();
    const all = [...localSleeps, ...driveSleeps];
    all.forEach(sleep => {
      const existing = byId.get(sleep.id);
      if (!existing) {
        byId.set(sleep.id, sleep);
        return;
      }
      const existingTs = new Date(existing.createdAt || 0).getTime();
      const newTs = new Date(sleep.createdAt || 0).getTime();
      if (newTs > existingTs) {
        byId.set(sleep.id, sleep);
      }
    });
    return Array.from(byId.values());
  }

  private mergeDevelopmentsByRecency(localDev: ChildMilestone[], driveDev: ChildMilestone[]): ChildMilestone[] {
    const byId = new Map<string, ChildMilestone>();
    const all = [...localDev, ...driveDev];
    all.forEach(dev => {
      const existing = byId.get(dev.id);
      if (!existing) {
        byId.set(dev.id, dev);
        return;
      }
      const existingTs = new Date(existing.completedAt || existing.createdAt || 0).getTime();
      const newTs = new Date(dev.completedAt || dev.createdAt || 0).getTime();
      if (newTs > existingTs) {
        byId.set(dev.id, dev);
      }
    });
    return Array.from(byId.values());
  }
}
