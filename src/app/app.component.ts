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
import { TemperatureService } from './services/temperature.service';
import { DevelopmentService } from './services/development.service';
import { AuthService } from './services/auth.service';
import { PwaService } from './services/pwa.service';
import { CapacitorService } from './core/capacitor.service';
import { DarkModeService } from './services/dark-mode.service';
import { ToastContainerComponent } from './components/toast-container/toast-container.component';
import { ModalLayoutComponent } from './components/shared/modal-layout/modal-layout.component';
import { FreeTrialWelcomeComponent } from './components/free-trial-welcome/free-trial-welcome.component';
import { ProGuestModalComponent } from './components/pro-guest-modal/pro-guest-modal.component';
import { WelcomeModalComponent } from './components/welcome-modal/welcome-modal.component';
import { PrivacyConsentComponent } from './components/privacy-consent/privacy-consent.component';
import { Header } from './components/header/header';
import { PageFooterComponent } from './components/page-footer/page-footer.component';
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
import { I18nService } from './services/i18n.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ManifestService } from './services/manifest.service';
import { EnvConfig } from './config/env.config';
import { SeoService } from './services/seo.service';
import { AnalyticsService } from './services/analytics.service';
import { AffiliateAttributionService } from './services/affiliate-attribution.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommonModule, FormsModule, ToastContainerComponent, ModalLayoutComponent, FreeTrialWelcomeComponent, ProGuestModalComponent, WelcomeModalComponent, PrivacyConsentComponent, TranslateModule],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class AppComponent implements OnInit, OnDestroy {
  protected readonly title = signal('Bebelul Meu');
  private i18n = inject(I18nService); // Initialize translations
  private darkMode = inject(DarkModeService); // Initialize dark mode (will restore from localStorage)
  protected translate = inject(TranslateService);
  private manifest = inject(ManifestService);
  modal = inject(ModalService);
  storage = inject(StorageService);
  googleDrive = inject(GoogleDriveService);
  pwa = inject(PwaService);
  capacitor = inject(CapacitorService);
  measurementService = inject(MeasurementService);
  medicineService = inject(MedicineService);
  diaperService = inject(DiaperService);
  diversificareService = inject(DiversificareService);
  teethingService = inject(TeethingService);
  feedingService = inject(FeedingService);
  formulaService = inject(FormulaService);
  sleepService = inject(SleepService);
  temperatureService = inject(TemperatureService);
  developmentService = inject(DevelopmentService);
  treatmentService = inject(TreatmentService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  protected auth = inject(AuthService);
  private seo = inject(SeoService);
  private analytics = inject(AnalyticsService);
  private affiliateAttribution = inject(AffiliateAttributionService);
  private routerSub: Subscription | null = null;

  // Navigation state
  showHeaderFooter = signal<boolean>(false);
  currentRoute = signal<string>('');

  newName = '';
  newBirthDate = '';
  newSex: 'male' | 'female' = 'male';

  driveChildren = signal<Child[]>([]);
  driveMeasurements = signal<Measurement[]>([]);
  driveVaccineDoneMap = signal<Record<string, Array<{vaccineId: string, dateAdministered: string | null}>>>({});
  driveActiveChildId = signal<string | null>(null);
  driveMedicines = signal<Medicine[]>([]);
  driveDiapers = signal<Diaper[]>([]);
  driveDiaperChanges = signal<any[]>([]);
  driveFoods = signal<FoodItem[]>([]);
  driveChildDiversificare = signal<ChildDiversificare[]>([]);
  driveChildTeeth = signal<ChildTooth[]>([]);
  driveFeedings = signal<FeedingEntry[]>([]);
  driveFormulas = signal<FormulaStock[]>([]);
  driveSleeps = signal<SleepEntry[]>([]);
  driveTemperatures = signal<any[]>([]);
  driveDevelopments = signal<ChildMilestone[]>([]);
  driveSummary = signal<{ local: any; drive: any } | null>(null);
  syncPromptDismissed = signal<boolean>(false);
  driveData = signal<any | null>(null);
  syncFetchInProgress = signal<boolean>(false);
  syncFetchError = signal<string | null>(null);
  showLocalOverwriteConfirm = signal<boolean>(false);
  private readonly syncPromptDismissedKey = 'sync_prompt_dismissed_v1';

  private driveDataListener = (event: any) => {
    const detail = event.detail || {};
    this.driveChildren.set(detail.children || []);
    this.driveMeasurements.set((detail.measurements || []).map((m: any) => ({ ...m, date: new Date(m.date) })));
    this.driveVaccineDoneMap.set(detail.vaccineDoneMap || {});
    this.driveActiveChildId.set(detail.activeChildId || null);
    this.driveMedicines.set(detail.medicines || []);
    this.driveDiapers.set(detail.diapers || []);
    this.driveDiaperChanges.set((detail.diaperChanges || []).map((c: any) => ({ ...c, timestamp: new Date(c.timestamp) })));
    this.driveFoods.set(detail.foods || []);
    this.driveChildDiversificare.set(detail.childDiversificare || []);
    this.driveChildTeeth.set(detail.childTeeth || []);
    this.driveFeedings.set(detail.feedings || []);
    this.driveFormulas.set(detail.formulas || []);
    this.driveSleeps.set(detail.sleeps || []);
    this.driveTemperatures.set((detail.temperatures || []).map((t: any) => ({ ...t, date: new Date(t.date) })));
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
    // Sync environment to window for early scripts (index.html)
    EnvConfig.syncToWindow();

    const attribution = this.affiliateAttribution.captureFromCurrentUrl();
    if (attribution) {
      this.analytics.trackEvent({
        category: 'Affiliate',
        action: 'affiliate_visit',
        label: attribution.code,
        metadata: { landingPath: attribution.landingPath },
      });
    }

    // Initialize Capacitor for mobile platforms
    this.capacitor.initializeApp();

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

    // Add global click marker
    document.addEventListener('click', this.createClickMarker.bind(this));

    // Scroll to top on every route change and update header/footer visibility
    this.routerSub = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event) => {
        // Update manifest when navigation happens (in case language changed)
        this.manifest.updateManifestLink(this.translate.currentLang);
        
        // Scroll to top on main content element
        if (event.urlAfterRedirects !== '/') {
          const mainContent = document.querySelector('app-root > main > div');
          if (mainContent) {
            mainContent.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }

        
        // Update current route and determine header/footer visibility
        const nav = event as NavigationEnd;
        this.currentRoute.set(nav.urlAfterRedirects);
        this.applyRouteSeo(nav.urlAfterRedirects);
        
        // Hide header/footer on login, landing, and feature pages (which have their own headers)
        const hideRoutes = ['/login', '/', '/vaccinations', '/measurements', '/diapers', '/feeding', '/sleep', '/development', '/medicine', '/tracker'];
        this.showHeaderFooter.set(!hideRoutes.includes(nav.urlAfterRedirects.split('?')[0]));
      });
      
    // Initial check for current route
    const initialRoute = this.router.url.split('?')[0];
    this.currentRoute.set(initialRoute);
    this.applyRouteSeo(this.router.url);
    const hideRoutes = ['/login', '/', '/vaccinations', '/measurements', '/diapers', '/feeding', '/sleep', '/development', '/medicine', '/tracker'];
    this.showHeaderFooter.set(!hideRoutes.includes(initialRoute));

    // Update manifest on language changes
    this.translate.onLangChange.subscribe(() => {
      this.manifest.updateManifestLink(this.translate.currentLang);
    });

    // Initial manifest setup
    this.manifest.updateManifestLink(this.translate.currentLang);
  }

  private applyRouteSeo(url: string): void {
    const current = this.getDeepestActivatedRoute(this.route);
    const seoConfig = current.snapshot.data?.['seo'];

    if (!seoConfig) {
      return;
    }

    const path = url.split('?')[0] || '/';
    this.seo.applyRouteSeo(seoConfig, path);
  }

  private getDeepestActivatedRoute(route: ActivatedRoute): ActivatedRoute {
    let current = route;

    while (current.firstChild) {
      current = current.firstChild;
    }

    return current;
  }



  private createClickMarker(event: MouseEvent): void {
    const marker = document.createElement('div');
    marker.className = 'click-marker';
    marker.style.left = `${event.clientX}px`;
    marker.style.top = `${event.clientY}px`;
    document.body.appendChild(marker);

    // Remove marker after animation completes
    setTimeout(() => {
      marker.remove();
    }, 600);
  }

  ngOnDestroy() {
    window.removeEventListener('driveSyncData', this.driveDataListener);
    window.removeEventListener('driveDataSummary', this.driveSummaryListener);
    document.removeEventListener('click', this.createClickMarker.bind(this));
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
      this.syncFetchError.set(this.translate.instant('errors.waitForDriveData'));
      return;
    }
    const driveChildren = driveData?.children ?? [];
    const driveMeasurements = driveData?.measurements ?? [];
    const driveVaccines = driveData?.vaccineDoneMap ?? {};
    const driveMedicines = driveData?.medicines ?? [];
    const driveDiapers = driveData?.diapers ?? [];
    const driveActive = driveData?.activeChildId ?? null;
    const driveFoods = driveData?.foods ?? [];
    const driveDiaperChanges = driveData?.diaperChanges ?? [];
    const driveChildDiversificare = driveData?.childDiversificare ?? [];
    const driveChildTeeth = driveData?.childTeeth ?? [];
    const driveFeedings = driveData?.feedings ?? [];
    const driveFormulas = driveData?.formulas ?? [];
    const driveSleeps = driveData?.sleeps ?? [];
    const driveTemperatures = driveData?.temperatures ?? [];
    const driveDevelopments = driveData?.developments ?? [];
    const driveTreatments = driveData?.treatments ?? [];
    const driveTreatmentDoses = driveData?.treatmentDoses ?? [];

    const localChildren = this.storage.children();
    const localMeasurements = this.measurementService.getAllMeasurements()();
    const localVaccines = this.getLocalVaccines();
    const localMedicines = this.medicineService.getAll()();
    const localDiapers = this.diaperService.allDiapers();
    const localDiaperChanges = this.diaperService.getAllDiaperChanges()();
    const localFoods = this.diversificareService.getFoods()();
    const localChildDiversificare = this.diversificareService.getChildDiversificare()();
    const localChildTeeth = this.teethingService.exportData();
    const localFeedings = this.feedingService.exportData();
    const localFormulas = this.formulaService.exportData();
    const localSleeps = this.sleepService.exportData();
    const localTemperatures = this.temperatureService.getAllTemperatures()();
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
        driveDiaperChanges,
        driveFoods,
        driveChildDiversificare,
        driveChildTeeth,
        driveFormulas,
        driveFeedings,
        driveSleeps,
        driveTemperatures,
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
        localDiaperChanges,
        localFoods,
        localChildDiversificare,
        localChildTeeth,
        localFormulas,
        localFeedings,
        localSleeps,
        localTemperatures,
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

    // Merge diaper changes by each item's timestamp
    const mergedDiaperChanges = this.mergeDiaperChangesByRecency(localDiaperChanges, driveDiaperChanges);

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

    // Merge temperatures by each item's date
    const mergedTemperatures = this.mergeTemperaturesByRecency(localTemperatures, driveTemperatures);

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
      mergedDiaperChanges,
      mergedFoods,
      mergedChildDiversificare,
      mergedChildTeeth,
      mergedFormulas,
      mergedFeedings,
      mergedSleeps,
      mergedTemperatures,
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

  private persistSyncResult(children: Child[], measurements: Measurement[], vaccines: Record<string, Array<{vaccineId: string, dateAdministered: string | null}>>, medicines: Medicine[], diapers: Diaper[], diaperChanges: any[], foods: FoodItem[], childDiversificare: ChildDiversificare[], childTeeth: ChildTooth[], formulas: FormulaStock[], feedings: FeedingEntry[], sleeps: SleepEntry[], temperatures: any[], developments: ChildMilestone[], treatments: Treatment[], treatmentDoses: TreatmentDose[], activeChildId: string | null) {
    this.storage.saveChildren(children);
    this.measurementService.setMeasurementsFromDrive(measurements);
    this.storage.saveVaccineDoneMap(vaccines);
    this.medicineService.setMedicinesFromDrive(medicines);
    this.diaperService.setDiapersFromDrive(diapers);
    this.diaperService.setDiaperChangesFromDrive(diaperChanges);
    this.diversificareService.setFoodsFromDrive(foods);
    this.diversificareService.setChildDiversificareFromDrive(childDiversificare);
    this.teethingService.importData(childTeeth);
    this.formulaService.setFormulaFromDrive(formulas);
    this.feedingService.setFeedingsFromDrive(feedings);
    this.sleepService.setFromDrive(sleeps);
    this.temperatureService.setTemperaturesFromDrive(temperatures);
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

  private getLocalVaccines(): Record<string, Array<{vaccineId: string, dateAdministered: string | null}>> {
    try {
      const data = JSON.parse(localStorage.getItem('vaccines_done_by_child') || '{}');
      
      // Migrate from old format (array of strings) to new format (array of objects)
      const migratedData: Record<string, Array<{vaccineId: string, dateAdministered: string | null}>> = {};
      
      for (const [childId, value] of Object.entries(data)) {
        if (Array.isArray(value)) {
          // Check if it's old format (array of strings) or new format (array of objects)
          if (value.length > 0 && typeof value[0] === 'string') {
            // Old format: convert strings to objects
            migratedData[childId] = value.map((vaccineId: string) => ({
              vaccineId,
              dateAdministered: null
            }));
          } else if (value.length > 0 && typeof value[0] === 'object') {
            // New format: keep as is
            migratedData[childId] = value;
          } else {
            // Empty array
            migratedData[childId] = [];
          }
        }
      }
      
      return migratedData;
    } catch {
      return {};
    }
  }

  private async checkUpgradeStatus() {
    const params = new URLSearchParams(window.location.search);
    if (params.has('upgraded')) {
      this.analytics.trackEvent({
        category: 'Conversion Funnel',
        action: 'checkout_return',
        metadata: { upgraded: params.get('upgraded') },
      });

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
        this.analytics.trackConversion('upgrade_success', undefined, { retries });
        this.modal.openProSuccess();
      } else {
        this.analytics.trackError('upgrade_confirmation_timeout', { retries });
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

  private mergeVaccinesByRecency(localVaccines: Record<string, Array<{vaccineId: string, dateAdministered: string | null}>>, driveVaccines: Record<string, Array<{vaccineId: string, dateAdministered: string | null}>>): Record<string, Array<{vaccineId: string, dateAdministered: string | null}>> {
    // Vaccines: merge by vaccineId, preferring the one with a non-null dateAdministered
    const result: Record<string, Array<{vaccineId: string, dateAdministered: string | null}>> = { ...localVaccines };
    
    Object.keys(driveVaccines).forEach(childId => {
      const localEntries = result[childId] || [];
      const driveEntries = driveVaccines[childId] || [];
      
      const byVaccineId = new Map<string, {vaccineId: string, dateAdministered: string | null}>();
      
      // Add local entries
      localEntries.forEach(entry => {
        byVaccineId.set(entry.vaccineId, entry);
      });
      
      // Add/merge drive entries
      driveEntries.forEach(entry => {
        const existing = byVaccineId.get(entry.vaccineId);
        if (!existing) {
          byVaccineId.set(entry.vaccineId, entry);
        } else if (entry.dateAdministered && !existing.dateAdministered) {
          // Prefer entry with dateAdministered
          byVaccineId.set(entry.vaccineId, entry);
        }
      });
      
      result[childId] = Array.from(byVaccineId.values());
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

  private mergeTemperaturesByRecency(localTemperatures: any[], driveTemperatures: any[]): any[] {
    const byId = new Map<string, any>();
    const all = [...localTemperatures, ...driveTemperatures];
    all.forEach(temp => {
      const existing = byId.get(temp.id);
      if (!existing) {
        byId.set(temp.id, temp);
        return;
      }
      const existingTs = new Date(existing.date || 0).getTime();
      const newTs = new Date(temp.date || 0).getTime();
      if (newTs > existingTs) {
        byId.set(temp.id, temp);
      }
    });
    return Array.from(byId.values());
  }

  private mergeDiaperChangesByRecency(localChanges: any[], driveChanges: any[]): any[] {
    const byId = new Map<string, any>();
    const all = [...localChanges, ...driveChanges];
    all.forEach(change => {
      const existing = byId.get(change.id);
      if (!existing) {
        byId.set(change.id, change);
        return;
      }
      const existingTs = new Date(existing.timestamp || 0).getTime();
      const newTs = new Date(change.timestamp || 0).getTime();
      if (newTs > existingTs) {
        byId.set(change.id, change);
      }
    });
    return Array.from(byId.values());
  }
}
