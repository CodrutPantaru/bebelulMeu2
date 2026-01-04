import { Component, signal, inject, OnInit, OnDestroy } from '@angular/core';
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
import { filter, Subscription } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommonModule, FormsModule, ToastContainerComponent, InstallModalComponent],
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
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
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
  private initialSyncResolved = false; // prevent repeated popups across navigations
  private readonly syncResolvedKey = 'drive_sync_resolved_v1';

  private driveDataListener = (event: any) => {
    // Nu mai face nimic dacă sincronizarea inițială s-a făcut deja
    if (this.initialSyncResolved) return;
    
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

  ngOnInit() {
    // Set default birth date to today
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    this.newBirthDate = `${year}-${month}-${day}`;

    // Check if user just returned from Stripe checkout
    this.checkUpgradeStatus();

    // Restore sync-resolved flag to avoid popup on every refresh
    const storedResolved = localStorage.getItem(this.syncResolvedKey);
    if (storedResolved === 'true') {
      this.initialSyncResolved = true;
    }

    window.addEventListener('driveSyncData', this.driveDataListener);
    // Scroll to top on every route change
    this.routerSub = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
  }

  ngOnDestroy() {
    window.removeEventListener('driveSyncData', this.driveDataListener);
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

  applySyncChoice(choice: 'drive' | 'local' | 'merge') {
    if (this.initialSyncResolved) {
      this.modal.closeSyncMode();
      return;
    }
    const driveChildren = this.driveChildren();
    const driveMeasurements = this.driveMeasurements();
    const driveVaccines = this.driveVaccineDoneMap();
    const driveMedicines = this.driveMedicines();
    const driveDiapers = this.driveDiapers();
    const driveActive = this.driveActiveChildId();
    const driveFoods = this.driveFoods();
    const driveChildDiversificare = this.driveChildDiversificare();
    const driveChildTeeth = this.driveChildTeeth();
    const driveFeedings = this.driveFeedings();
    const driveFormulas = this.driveFormulas();
    const driveSleeps = this.driveSleeps();
    const driveDevelopments = this.driveDevelopments();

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
    const localActive = this.storage.activeChildId();

    const markDone = () => {
      this.initialSyncResolved = true;
      this.modal.closeSyncMode();
      localStorage.setItem(this.syncResolvedKey, 'true');
    };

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
        driveActive ?? driveChildren[0]?.id ?? null
      );
      markDone();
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
        localActive ?? localChildren[0]?.id ?? null
      );
      markDone();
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
      mergedActive
    );
    markDone();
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

  private persistSyncResult(children: Child[], measurements: Measurement[], vaccines: Record<string, string[]>, medicines: Medicine[], diapers: Diaper[], foods: FoodItem[], childDiversificare: ChildDiversificare[], childTeeth: ChildTooth[], formulas: FormulaStock[], feedings: FeedingEntry[], sleeps: SleepEntry[], developments: ChildMilestone[], activeChildId: string | null) {
    this.storage.saveChildren(children);
    this.measurementService.setMeasurementsFromDrive(measurements);
    localStorage.setItem('vaccines_done_by_child', JSON.stringify(vaccines));
    this.medicineService.setMedicinesFromDrive(medicines);
    this.diaperService.setDiapersFromDrive(diapers);
    this.diversificareService.setFoodsFromDrive(foods);
    this.diversificareService.setChildDiversificareFromDrive(childDiversificare);
    this.teethingService.importData(childTeeth);
    this.formulaService.setFormulaFromDrive(formulas);
    this.feedingService.setFeedingsFromDrive(feedings);
    this.sleepService.setFromDrive(sleeps);
    this.developmentService.importData(developments);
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
