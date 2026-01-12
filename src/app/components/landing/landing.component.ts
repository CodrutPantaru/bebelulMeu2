import { CommonModule } from "@angular/common";
import { Component, inject, signal, computed, OnInit, OnDestroy, HostListener, effect } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterModule, ActivatedRoute, NavigationEnd } from "@angular/router";
import { Location } from "@angular/common";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";
import { StorageService } from "../../services/storage.service";
import { SupabaseService } from "../../services/supabase.service";
import { Child } from "../../models/child.model";
import { UsefulNumber } from "../../models/useful-number.model";
import { DiversificareService } from "../../services/diversificare.service";
import { MedicineService } from "../../services/medicine.service";
import { MeasurementService } from "../../services/measurement.service";
import { DiaperService } from "../../services/diaper.service";
import { FormulaService } from "../../services/formula.service";
import { FeedingService } from "../../services/feeding.service";
import { SleepService } from "../../services/sleep.service";
import { DevelopmentService } from "../../services/development.service";
import { TreatmentService } from "../../services/treatment.service";
import { Header } from "../header/header";
import { AuthService } from "../../services/auth.service";
import { ToastService } from "../../services/toast.service";
import { ModalService } from "../../services/modal.service";
import { DemoDataService } from "../../services/demo-data.service";
import { PushNotificationService } from "../../services/push-notification.service";
import { buildAffiliateLink } from "../../config/affiliate.config";
import { ModalLayoutComponent } from "../shared/modal-layout/modal-layout.component";
import { filter, Subject, takeUntil } from "rxjs";
import { SelectOnFocusDirective } from "../../directives/select-on-focus.directive";
import { NumberInputDirective } from "../../directives/number-input.directive";

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, ModalLayoutComponent, SelectOnFocusDirective],
  templateUrl: './landing.html',
  styleUrls: ['./landing.css']
})
export class LandingComponent implements OnInit, OnDestroy {
  private storage = inject(StorageService);
  private supabase = inject(SupabaseService).getClient();
  private diversificareService = inject(DiversificareService);
  router = inject(Router);
  private route = inject(ActivatedRoute);
  private location = inject(Location);
  private medicineService = inject(MedicineService);
  private measurementService = inject(MeasurementService);
  diaperService = inject(DiaperService);
  formulaService = inject(FormulaService);
  private feedingService = inject(FeedingService);
  private sleepService = inject(SleepService);
  private developmentService = inject(DevelopmentService);
  private medicationNotificationCheckInterval: any;
  private visibilityChangeListener: (() => void) | null = null;
  private clockInterval: any;
  private destroy$ = new Subject<void>();
  private treatmentService = inject(TreatmentService);
  private toast = inject(ToastService);
  private demoData = inject(DemoDataService);
  private pushNotification = inject(PushNotificationService);
  auth = inject(AuthService);
  modal = inject(ModalService);
  private sanitizer = inject(DomSanitizer);
  Math = Math;

  babyName = '';
  birthDate = new Date().toISOString().split('T')[0];
  babySex: 'male' | 'female' = 'male';
  showChildDrawer = signal(false);
  selectedChildId = signal<string | null>(null);
  
  // Manage body overflow based on drawer state
  private overflowEffect = effect(() => {
    if (this.showChildDrawer()) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  });

  // Auto-select child when storage loads on Android
  private childSelectionEffect = effect(() => {
    const children = this.storage.children();
    const activeChild = this.storage.activeChildId();
    const currentSelection = this.selectedChildId();
    
    // Only auto-select if nothing is selected yet and we have children
    if (!currentSelection && children.length > 0) {
      const activeChildExists = activeChild && children.some(c => c.id === activeChild);
      
      if (activeChildExists) {
        this.selectedChildId.set(activeChild);
      } else {
        const firstId = children[0].id;
        this.selectedChildId.set(firstId);
        this.storage.setActiveChild(firstId);
      }
    }
  });

  childPendingDelete = signal<Child | null>(null);
  childEditingName = signal<Child | null>(null);
  editChildNameValue = '';
  editChildBirthDate = '';
  showDiaperWarningModal = signal(false);
  diaperWarningLink = signal('');
  showDiaperAssignModal = signal(false);
  childForDiaperAssign = signal<string | null>(null);
  showQuickDiaperModal = signal(false);
  childForQuickDiaper = signal<string | null>(null);
  showQuickFeedingModal = signal(false);
  childForQuickFeeding = signal<string | null>(null);
  quickFeedingForm = signal({ type: 'breastmilk' as 'breastmilk' | 'pumped' | 'formula', portions: 1, pumpedVolume: 90, consumedMl: null as number | null });
  consumeFormulaFromStock = signal(true);
  consumeDiaperFromStock = signal(true);
  consumeMedicineFromStock = signal(true);
  breastfeedingStartTime = signal<number | null>(null);
  breastfeedingElapsed = signal(0);
  breastfeedingCompleted = signal(false);
  breastfeedingFinalDuration = signal(0);
  breastfeedingFinalVolume = signal(0);
  breastfeedingTimer: any = null;
  breastSide = signal<'left' | 'right' | 'both'>('left');
  leftBreastDuration = signal(0);
  rightBreastDuration = signal(0);
  breastfeedingNotificationInterval = signal(30);
  breastfeedingTimerId: string | null = null;
  breastfeedingVolumeMode = signal<'time' | 'age' | 'blend' | 'custom'>('blend');
  usefulNumbers = signal<UsefulNumber[]>([]);
  
  // Drawer drag state
  private dragStartY = 0;
  private isDragging = false;
  editingNumber = signal<UsefulNumber | null>(null);
  newNumberTitle = '';
  newNumberPhone = '';
  newNumberCategory: 'medical' | 'emergency' | 'support' | 'other' = 'other';
  newNumberColor: 'red' | 'purple' | 'blue' | 'amber' | 'green' | 'pink' = 'blue';
  affiliateLinks = {
    diapers: buildAffiliateLink('scutece copii'),
    formula: buildAffiliateLink('lapte praf bebelusi'),
    antiInflammatory: buildAffiliateLink('antiinflamatoare copii')
  };
  private selectedChildIdOrActive = computed(() => this.selectedChildId() ?? this.storage.activeChildId());
  selectedChild = computed(() => {
    const id = this.selectedChildIdOrActive();
    return id ? this.storage.getChild(id) ?? null : null;
  });

  // UI animation state
  animateSelectedChild = signal(false);
  
  // Track which children are sleeping (can be multiple)
  sleepingChildId = signal<string[]>([]);

  childForDelete = computed(() => {
    return this.selectedChild() ?? this.storage.getActiveChild() ?? null;
  });

  medsExpiringSoon = computed(() =>
    this.medicineService
      .getAll()()
      .some(m => m.status !== 'expired' && this.medicineService.expiresInDays(m) <= 3)
  );

  notificationPermissionGranted = computed(() => {
    if (this.auth.user() && typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted';
    }
    return false;
  });

  diapersLowSoon = computed(() => {
    const list = this.diaperService.allDiapers();
    return list.some(d => d.stockCount === 0 || (d.stockCount > 0 && this.diaperService.calculateDaysUntilRestock(d.stockCount, d.avgDailyUsage) <= 7));
  });

  formulaLowSoon = computed(() => {
    const list = this.formulaService.allFormula();
    return list.some(f => {
      const hasPackageInfo = (f.packageGrams || 0) > 0 && (f.doseMl || 0) > 0;
      if (!hasPackageInfo) return false;

      const totalPortions = Math.floor(((f.numberOfPackages || 1) * (f.packageGrams || 0)) / (f.doseMl || 1));
      const remainingPortions = Math.max(0, totalPortions - (f.consumedPortions || 0));
      if (remainingPortions <= 0) return true; // already out

      const avgDaily = this.formulaService.calculateAveragePortionsPerDayFromFeedings(this.feedingService, f.id);
      if (!avgDaily || avgDaily <= 0) return false;

      const days = Math.ceil(remainingPortions / avgDaily);
      return days <= 3;
    });
  });

  availableDiapers = computed(() => {
    const childId = this.childForDiaperAssign();
    if (!childId) return [];
    
    const all = this.diaperService.allDiapers();
    // Show diapers that have stock and don't already have this child assigned
    return all.filter(d => {
      const hasStock = d.stockCount > 0;
      const notAssignedToThisChild = !d.usedBy || !d.usedBy.includes(childId);
      return hasStock && notAssignedToThisChild;
    });
  });

  availableFormulas = computed(() => {
    const childId = this.childForQuickFeeding();
    if (!childId) return [];
    
    const all = this.formulaService.allFormula();
    return all.filter(f => {
      // Calculate total portions from numberOfPackages * packageGrams / doseMl
      const totalPortions = f.numberOfPackages && f.packageGrams && f.doseMl
        ? Math.floor((f.numberOfPackages * f.packageGrams) / f.doseMl)
        : 0;
      const remainingPortions = Math.max(0, totalPortions - (f.consumedPortions || 0));
      const hasStock = remainingPortions > 0;
      const isAssignedToThisChild = f.usedBy && f.usedBy.includes(childId);
      
      // Show formulas with stock OR already assigned to this child
      return hasStock || isAssignedToThisChild;
    });
  });

  availableDiapersForQuick = computed(() => {
    const childId = this.childForQuickDiaper();
    if (!childId) return [];
    
    const all = this.diaperService.allDiapers();
    return all.filter(d => {
      const hasStock = d.stockCount > 0;
      const isAssignedToThisChild = d.usedBy && d.usedBy.includes(childId);
      
      // Show diapers with stock OR already assigned to this child
      return hasStock || isAssignedToThisChild;
    });
  });

  isDemo = false;

  goToDataBackup(): void {
    this.router.navigate(['/data-backup']);
  }

  isAddChildFormValid(): boolean {
    return this.babyName.trim().length > 0 && this.birthDate.trim().length > 0;
  }

  private notifyIfHalfBoxOrLess(lotId: string) {
    const lot = this.formulaService.allFormula().find(f => f.id === lotId);
    if (!lot) return;

    const perBoxPortions = Math.floor((lot.packageGrams || 0) / (lot.doseMl || 1));
    const totalPortions = Math.floor(((lot.numberOfPackages || 1) * (lot.packageGrams || 0)) / (lot.doseMl || 1));
    const remainingPortions = Math.max(0, totalPortions - (lot.consumedPortions || 0));

    if (perBoxPortions > 0 && remainingPortions <= Math.ceil(perBoxPortions / 2)) {
      this.toast.warning('⚠️ Mai ai aproximativ jumătate de cutie. Recomandare: comandă din timp ca să nu rămâi fără stoc.');
    }
  }

  isEditChildFormValid(): boolean {
    return this.editChildNameValue.trim().length > 0 && this.editChildBirthDate.trim().length > 0;
  }

  isNumberFormValid(): boolean {
    return this.newNumberTitle.trim().length > 0 && this.newNumberPhone.trim().length > 0;
  }

  hasActiveDiaper(childId: string): boolean {
    return !!this.diaperService.getActiveDiaperByChild(childId)();
  }

  openDiaperAssignModal(childId: string, event?: Event) {
    event?.stopPropagation();
    this.childForDiaperAssign.set(childId);
    this.showDiaperAssignModal.set(true);
  }

  openQuickDiaperModal(childId: string, event?: Event) {
    event?.stopPropagation();
    this.childForQuickDiaper.set(childId);
    this.consumeDiaperFromStock.set(true);
    this.showQuickDiaperModal.set(true);
  }

  closeQuickDiaperModal() {
    this.showQuickDiaperModal.set(false);
    this.childForQuickDiaper.set(null);
  }

  closeDiaperAssignModal() {
    this.showDiaperAssignModal.set(false);
    this.childForDiaperAssign.set(null);
  }

  assignDiaperToChild(diaperId: string) {
    const childId = this.childForDiaperAssign();
    if (!childId) return;
    
    this.diaperService.addChildToDiaper(diaperId, childId);
    this.toast.success('Lotul de scutece a fost asignat copilului!');
    this.closeDiaperAssignModal();
  }

  assignDiaperAndContinue(diaperId: string) {
    const childId = this.childForQuickDiaper();
    if (!childId) return;
    
    // Assign diaper to child if not already assigned
    const diaper = this.diaperService.allDiapers().find(d => d.id === diaperId);
    if (diaper && (!diaper.usedBy || !diaper.usedBy.includes(childId))) {
      this.diaperService.addChildToDiaper(diaperId, childId);
    }
    
    // Enable stock consumption by default when selecting
    this.consumeDiaperFromStock.set(true);
  }

  getDiaperLabel(diaper: any): string {
    const brandLabels: Record<string, string> = {
      'pampers': 'Pampers',
      'pampers-premium': 'Pampers Premium',
      'huggies': 'Huggies',
      'libero': 'Libero',
      'lillydoo': 'Lillydoo',
      'other': 'Altele'
    };
    const sizeLabels: Record<string, string> = {
      'newborn': 'Nou născut',
      'small': 'Mic (S)',
      'medium': 'Mediu (M)',
      'large': 'Mare (L)',
      'xlarge': 'Extra Mare (XL)'
    };
    return `${brandLabels[diaper.brand] || diaper.brand} - ${sizeLabels[diaper.size] || diaper.size}`;
  }

  canSaveQuickFeeding(): boolean {
    const form = this.quickFeedingForm();
    
    // Pentru alăptare directă, trebuie să fie completă (oprit cronometrul)
    if (form.type === 'breastmilk') {
      return this.breastfeedingCompleted();
    }
    
    // Pentru lapte muls, oricând e valid
    if (form.type === 'pumped') return true;
    
    // Pentru formulă, validăm porții și consumul efectiv
    if (form.type === 'formula') {
      const portions = form.portions || 0;
      const preparedVolume = portions > 0 ? portions * 30 : 0;
      const consumed = form.consumedMl ?? preparedVolume;
      return portions > 0 && preparedVolume > 0 && consumed > 0 && consumed <= preparedVolume + 1e-6;
    }
    
    return false;
  }

  hasActiveFormula(childId: string): boolean {
    return !!this.formulaService.getActiveFormulaByChild(childId)();
  }

  assignFormulaAndContinue(formulaId: string) {
    const childId = this.childForQuickFeeding()!;
    this.formulaService.addChildToFormula(formulaId, childId);
    // Form will automatically update since we're using signals
  }

  getDefaultPortions(childId: string): number {
    const child = this.storage.getChild(childId);
    if (!child) return 3;
    
    const birth = new Date(child.birthDate);
    const now = new Date();
    const ageMonths = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));
    
    // Age-based default portions (scoops of 5g powder) per feeding
    // Standard ratio: ~30ml water per 1 scoop (5g)
    if (ageMonths < 1) return 2;      // 0-1 month: ~60ml → 2 scoops
    if (ageMonths < 2) return 3;      // 1-2 months: ~90ml → 3 scoops
    if (ageMonths < 4) return 4;      // 2-4 months: ~120ml → 4 scoops
    if (ageMonths < 6) return 5;      // 4-6 months: ~150ml → 5 scoops
    if (ageMonths < 12) return 5;     // 6-12 months: ~150-180ml → 5 scoops (starting solids)
    return 4;                         // 12+ months: ~120-150ml → 4 scoops (mostly solids)
  }

  openQuickFeedingModal(childId: string, event?: Event) {
    event?.stopPropagation();
    this.childForQuickFeeding.set(childId);
    const defaultPortions = this.getDefaultPortions(childId);
    this.quickFeedingForm.set({ type: 'breastmilk', portions: defaultPortions, pumpedVolume: 90, consumedMl: null });
    this.showQuickFeedingModal.set(true);
  }

  closeQuickFeedingModal() {
    this.showQuickFeedingModal.set(false);
    this.childForQuickFeeding.set(null);
    
    // Full reset when closing modal
    this.breastfeedingStartTime.set(null);
    this.breastfeedingElapsed.set(0);
    this.breastfeedingCompleted.set(false);
    this.breastfeedingFinalDuration.set(0);
    this.breastfeedingFinalVolume.set(0);
    this.leftBreastDuration.set(0);
    this.rightBreastDuration.set(0);
    this.breastSide.set('left');
  }

  getFormulaPortions(formula: any): number {
    if (!formula.numberOfPackages || !formula.packageGrams || !formula.doseMl) return 0;
    const totalPortions = Math.floor((formula.numberOfPackages * formula.packageGrams) / formula.doseMl);
    const consumed = formula.consumedPortions || 0;
    return Math.max(0, totalPortions - consumed);
  }

  startBreastfeedingTimer() {
    this.breastfeedingStartTime.set(Date.now());
    this.breastfeedingElapsed.set(0);
    this.breastfeedingCompleted.set(false);

    // Save timer to database for cron job notifications
    this.saveTimerToDatabase();

    this.breastfeedingTimer = setInterval(() => {
      const start = this.breastfeedingStartTime();
      if (start) {
        const elapsed = Math.floor((Date.now() - start) / 1000);
        this.breastfeedingElapsed.set(elapsed);

        // Show notification at configured interval (fallback if push fails)
        const notificationInterval = this.breastfeedingNotificationInterval() * 60; // Convert to seconds
        if (elapsed === notificationInterval) {
          this.showBreastfeedingNotification(`⏱️ Timer de alăptare rulează de ${this.breastfeedingNotificationInterval()} minute. ${this.getBreastfeedingDuration()} acumulat.`);
          this.toast.info(`⏱️ Timer de alăptare rulează de ${this.breastfeedingNotificationInterval()} minute. ${this.getBreastfeedingDuration()} acumulat.`, 5000);
        }

        // Auto-stop at 3 hours (safety limit)
        if (elapsed >= 10800) { // 3 * 60 * 60 seconds
          this.showBreastfeedingNotification('⏰ Timer de alăptare a ajuns la 3 ore. Oprit automat pentru siguranță.');
          this.toast.warning('⏰ Timer de alăptare a ajuns la 3 ore. Oprit automat pentru siguranță.', 5000);
          this.stopBreastfeedingTimer();
        }
      }
    }, 1000);
  }

  switchBreastSide(side: 'left' | 'right' | 'both') {
    const currentElapsed = this.breastfeedingElapsed();
    
    // Save duration for current side
    if (this.breastSide() === 'left') {
      this.leftBreastDuration.set(currentElapsed);
    } else if (this.breastSide() === 'right') {
      this.rightBreastDuration.set(currentElapsed);
    }
    
    // Switch to new side
    this.breastSide.set(side);
    
    // Reset timer for new side
    this.breastfeedingStartTime.set(Date.now());
    this.breastfeedingElapsed.set(0);
  }

  stopBreastfeedingTimer() {
    if (this.breastfeedingTimer) {
      clearInterval(this.breastfeedingTimer);
      this.breastfeedingTimer = null;
    }

    // Delete timer from database
    this.deleteTimerFromDatabase();
    
    // Save duration for current side
    const currentElapsed = this.breastfeedingElapsed();
    if (this.breastSide() === 'left') {
      this.leftBreastDuration.update(d => d + currentElapsed);
    } else if (this.breastSide() === 'right') {
      this.rightBreastDuration.update(d => d + currentElapsed);
    } else if (this.breastSide() === 'both') {
      // For 'both', split time between left and right
      this.leftBreastDuration.update(d => d + Math.floor(currentElapsed / 2));
      this.rightBreastDuration.update(d => d + Math.floor(currentElapsed / 2));
    }
    
    // Calculate total duration and volume
    const totalDuration = this.leftBreastDuration() + this.rightBreastDuration();
    
    // Calculate volume based on total duration
    const totalMinutes = Math.floor(totalDuration / 60);
    const firstTenMinutes = Math.min(totalMinutes, 10);
    const additionalMinutes = Math.max(0, totalMinutes - 10);
    const totalVolume = (firstTenMinutes * 22) + (additionalMinutes * 10);
    
    // Save feeding immediately
    this.saveBreastfeedingToFeeding(totalDuration, totalVolume);
    
    // Reset all breastfeeding state
    this.breastfeedingStartTime.set(null);
    this.breastfeedingElapsed.set(0);
    this.breastfeedingCompleted.set(false);
    this.breastfeedingFinalDuration.set(0);
    this.breastfeedingFinalVolume.set(0);
    this.leftBreastDuration.set(0);
    this.rightBreastDuration.set(0);
    this.breastSide.set('left');
    localStorage.removeItem('breastfeedingState');
  }

  resetBreastfeedingTimer() {
    // Stop timer if running
    if (this.breastfeedingTimer) {
      clearInterval(this.breastfeedingTimer);
      this.breastfeedingTimer = null;
    }
    
    // Delete timer from database without saving
    this.deleteTimerFromDatabase();
    
    // Clear all state
    this.breastfeedingStartTime.set(null);
    this.breastfeedingElapsed.set(0);
    this.breastfeedingCompleted.set(false);
    this.breastfeedingFinalDuration.set(0);
    this.breastfeedingFinalVolume.set(0);
    this.leftBreastDuration.set(0);
    this.rightBreastDuration.set(0);
    this.breastSide.set('left');
    localStorage.removeItem('breastfeedingState');
  }

  private saveBreastfeedingToFeeding(totalDuration: number, volumeMl: number) {
    const childId = this.childForQuickFeeding();
    if (!childId) return;

    const leftMins = Math.floor(this.leftBreastDuration() / 60);
    const rightMins = Math.floor(this.rightBreastDuration() / 60);
    const leftSecs = this.leftBreastDuration() % 60;
    const rightSecs = this.rightBreastDuration() % 60;
    
    let breastInfo = '';
    if (leftMins > 0 || leftSecs > 0) {
      breastInfo += `Sân stâng: ${leftMins}:${leftSecs.toString().padStart(2, '0')}`;
    }
    if (rightMins > 0 || rightSecs > 0) {
      if (breastInfo) breastInfo += ' | ';
      breastInfo += `Sân drept: ${rightMins}:${rightSecs.toString().padStart(2, '0')}`;
    }
    
    const notes = `Alăptare - ${breastInfo} (~${volumeMl}ml estimat)`;

    this.feedingService.addFeeding({
      childId,
      volumeMl,
      type: 'breastmilk',
      timestamp: new Date().toISOString(),
      notes
    });

    this.toast.success(`Alăptare salvată: ${volumeMl}ml`);
  }

  async saveTimerToDatabase() {
    const subscription = this.pushNotification.getSubscription();
    if (!subscription) {
      this.toast.warning('Activează notificările pentru alerte în background', 3000);
      return;
    }

    try {
      const { data: { user } } = await this.supabase.auth.getUser();
      if (!user) {
        this.toast.warning('Loghează-te pentru notificări în background', 4000);
        return;
      }

      const { data, error } = await this.supabase
        .from('breastfeeding_timers')
        .insert({
          user_id: user.id,
          subscription: subscription.toJSON(),
          notification_interval_minutes: this.breastfeedingNotificationInterval()
        })
        .select()
        .single();

      if (error) {
        // Error handled silently
      } else if (data) {
        this.breastfeedingTimerId = data.id;
      }
    } catch (error) {
      // Error handled silently
    }
  }

  async deleteTimerFromDatabase() {
    if (!this.breastfeedingTimerId) return;

    try {
      const { error } = await this.supabase
        .from('breastfeeding_timers')
        .delete()
        .eq('id', this.breastfeedingTimerId);

      if (error) {
        // Error handled silently
      } else {
        this.breastfeedingTimerId = null;
      }
    } catch (error) {
      // Error handled silently
    }
  }

  saveBreastfeedingState(): void {
    const state = {
      isActive: this.isBreastfeedingActive(),
      startTime: this.breastfeedingStartTime(),
      leftDuration: this.leftBreastDuration(),
      rightDuration: this.rightBreastDuration(),
      currentSide: this.breastSide(),
      childId: this.childForQuickFeeding(),
      lastNotificationTime: Date.now()
    };
    localStorage.setItem('breastfeedingState', JSON.stringify(state));
  }

  restoreBreastfeedingTimer(): void {
    const saved = localStorage.getItem('breastfeedingState');
    if (!saved) return;

    try {
      const state = JSON.parse(saved);
      if (!state.isActive) {
        localStorage.removeItem('breastfeedingState');
        return;
      }

      // Calculate elapsed time since app was closed
      const elapsed = Date.now() - state.startTime;
      const elapsedSeconds = Math.floor(elapsed / 1000);

      // Check if notification interval was passed while app was closed
      const notificationInterval = this.breastfeedingNotificationInterval() * 60; // Convert to seconds
      const totalElapsed = (state.currentSide === 'left' ? state.leftDuration : state.rightDuration) + elapsedSeconds;
      
      if (totalElapsed >= notificationInterval && state.lastNotificationTime < state.startTime) {
        // Show notification for missed interval
        this.showBreastfeedingNotification(`⏱️ Timer de alăptare a depășit ${this.breastfeedingNotificationInterval()} minute în background!`);
        this.toast.info(`⏱️ Timer de alăptare a depășit ${this.breastfeedingNotificationInterval()} minute în background!`, 5000);
      }

      // Update durations based on which side was active
      if (state.currentSide === 'left') {
        this.leftBreastDuration.set(state.leftDuration + elapsedSeconds);
      } else if (state.currentSide === 'right') {
        this.rightBreastDuration.set(state.rightDuration + elapsedSeconds);
      }

      // Restore state
      this.childForQuickFeeding.set(state.childId);
      this.breastSide.set(state.currentSide);
      this.breastfeedingStartTime.set(Date.now()); // Set new start time for display
      this.showQuickFeedingModal.set(true);

      // Restart timer
      this.startBreastfeedingTimer();

      // Show notification
      this.toast.info(`⏱️ Timer de alăptare reactivat. ${this.getBreastfeedingDuration()} acumulat.`, 5000);
    } catch (e) {
      localStorage.removeItem('breastfeedingState');
    }
  }

  handleVisibilityChange(): void {
    if (document.hidden) {
      // App goes to background - save state
      if (this.isBreastfeedingActive()) {
        this.saveBreastfeedingState();
      }
    } else {
      // App comes to foreground - verify timer still running
      if (this.isBreastfeedingActive()) {
        // Timer is already running, no need to do anything
        return;
      }
    }
  }

  isBreastfeedingActive(): boolean {
    return this.breastfeedingStartTime() !== null;
  }

  getBreastfeedingDuration(): string {
    const seconds = this.breastfeedingElapsed();
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  getFormattedFinalDuration(): string {
    const seconds = this.breastfeedingFinalDuration();
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  calculateBreastmilkVolume(): number {
    const mode = this.breastfeedingVolumeMode();
    const side = this.breastSide();
    
    if (mode === 'custom') {
      const saved = parseInt(localStorage.getItem('customBreastfeedingVolume') || '0', 10);
      if (!isNaN(saved) && saved > 0) return saved;
      // fall through to age-based fallback if not set
    }
    
    // Get flow rates from localStorage (default 22 ml/min)
    const leftFlow = parseInt(localStorage.getItem('leftBreastFlowRate') || '22', 10);
    const rightFlow = parseInt(localStorage.getItem('rightBreastFlowRate') || '22', 10);
    
    let timeBasedVolume = 0;
    
    if (side === 'both') {
      // Calculate for each breast separately
      const leftMinutes = Math.floor(this.leftBreastDuration() / 60);
      const rightMinutes = Math.floor(this.rightBreastDuration() / 60);
      
      const leftFirstTen = Math.min(leftMinutes, 10);
      const leftAdditional = Math.max(0, leftMinutes - 10);
      const leftVolume = (leftFirstTen * leftFlow) + (leftAdditional * 10);
      
      const rightFirstTen = Math.min(rightMinutes, 10);
      const rightAdditional = Math.max(0, rightMinutes - 10);
      const rightVolume = (rightFirstTen * rightFlow) + (rightAdditional * 10);
      
      timeBasedVolume = leftVolume + rightVolume;
    } else {
      // Single breast
      const totalMinutes = Math.floor(this.breastfeedingElapsed() / 60);
      const flowRate = side === 'left' ? leftFlow : rightFlow;
      const firstTenMinutes = Math.min(totalMinutes, 10);
      const additionalMinutes = Math.max(0, totalMinutes - 10);
      timeBasedVolume = (firstTenMinutes * flowRate) + (additionalMinutes * 10);
    }

    // Mode: time-only
    if (mode === 'time') {
      return timeBasedVolume;
    }

    // Get child age-based volume
    const childId = this.childForQuickFeeding();
    let expectedVolume = 90; // default
    
    if (childId) {
      const child = this.storage.getChild(childId);
      if (child) {
        const birth = new Date(child.birthDate);
        const now = new Date();
        const ageMonths = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));
        
        if (ageMonths < 1) expectedVolume = 60;
        else if (ageMonths < 2) expectedVolume = 90;
        else if (ageMonths < 4) expectedVolume = 120;
        else if (ageMonths < 6) expectedVolume = 150;
        else if (ageMonths < 12) expectedVolume = 150;
        else expectedVolume = 120;
      }
    }

    // Mode: age-only or fallback for unset custom
    if (mode === 'age' || mode === 'custom') {
      return expectedVolume;
    }

    // Mode: blend (default)
    const totalMinutes = side === 'both' 
      ? Math.floor((this.leftBreastDuration() + this.rightBreastDuration()) / 60)
      : Math.floor(this.breastfeedingElapsed() / 60);
    if (totalMinutes === 0) return expectedVolume;
    const maxReasonable = Math.round(expectedVolume * 1.5);
    return Math.min(timeBasedVolume, maxReasonable);
  }

  updateQuickFeedingType(type: 'breastmilk' | 'pumped' | 'formula') {
    this.quickFeedingForm.update(form => {
      const next = { ...form, type };
      if (type === 'formula') {
        const prepared = (next.portions || 0) * 30;
        if (next.consumedMl === null || next.consumedMl === undefined) {
          next.consumedMl = prepared || null;
        }
      }
      return next;
    });
    // Reset breastfeeding timer when switching away from breastmilk
    if (type !== 'breastmilk') {
      this.resetBreastfeedingTimer();
    }
  }

  updatePumpedVolume(volume: number) {
    const v = Number(volume);
    if (isNaN(v)) return;
    const clamped = Math.max(10, Math.min(300, v));
    this.quickFeedingForm.update(form => ({ ...form, pumpedVolume: clamped }));
  }

  updateQuickFeedingPortions(portions: number) {
    this.quickFeedingForm.update(form => {
      const prevPrepared = (form.portions || 0) * 30;
      const newPortions = Math.max(1, Math.min(10, portions));
      const newPrepared = newPortions * 30;
      const wasDefault = form.consumedMl === null || form.consumedMl === undefined || Math.abs((form.consumedMl || 0) - prevPrepared) < 0.5;
      return {
        ...form,
        portions: newPortions,
        consumedMl: wasDefault ? newPrepared : form.consumedMl
      };
    });
  }

  updateQuickFeedingConsumed(volume: number) {
    const v = Number(volume);
    if (isNaN(v)) return;
    this.quickFeedingForm.update(form => {
      const prepared = (form.portions || 0) * 30;
      const clamped = Math.max(0, Math.min(v, prepared || v));
      return { ...form, consumedMl: clamped };
    });
  }

  saveQuickFeeding() {
    const childId = this.childForQuickFeeding();
    if (!childId) return;

    const form = this.quickFeedingForm();
    const activeFormula = this.formulaService.getActiveFormulaByChild(childId)();
    
    let volumeMl: number;
    let notes: string;
    
    if (form.type === 'breastmilk') {
      // Use calculated volume from breastfeeding timer
      volumeMl = this.breastfeedingCompleted() ? this.breastfeedingFinalVolume() : this.calculateBreastmilkVolume();
      const leftMins = Math.floor(this.leftBreastDuration() / 60);
      const rightMins = Math.floor(this.rightBreastDuration() / 60);
      const leftSecs = this.leftBreastDuration() % 60;
      const rightSecs = this.rightBreastDuration() % 60;
      
      let breastInfo = '';
      if (leftMins > 0 || leftSecs > 0) {
        breastInfo += `Sân stâng: ${leftMins}:${leftSecs.toString().padStart(2, '0')}`;
      }
      if (rightMins > 0 || rightSecs > 0) {
        if (breastInfo) breastInfo += ' | ';
        breastInfo += `Sân drept: ${rightMins}:${rightSecs.toString().padStart(2, '0')}`;
      }
      
      notes = `Alăptare - ${breastInfo} (~${volumeMl}ml estimat)`;
    } else if (form.type === 'pumped') {
      volumeMl = form.pumpedVolume;
      notes = `Alăptare - lapte muls (${volumeMl}ml)`;
    } else {
      // Formula: calculate prepared vs. consumed
      const scoops = form.portions;
      const preparedVolume = scoops * 30;
      const consumed = form.consumedMl ?? preparedVolume;
      const safeConsumed = Math.max(0, Math.min(consumed, preparedVolume));
      volumeMl = safeConsumed;
      notes = safeConsumed < preparedVolume
        ? `Alimentare rapidă - ${scoops} linguriți (${scoops * 5}g praf), a băut ${safeConsumed}ml din ${preparedVolume}ml`
        : `Alimentare rapidă - ${scoops} linguriți (${scoops * 5}g praf)`;
    }

    // Add feeding record
    this.feedingService.addFeeding({
      childId,
      volumeMl,
      preparedVolumeMl: form.type === 'formula' ? form.portions * 30 : undefined,
      preparedPortions: form.type === 'formula' ? form.portions : undefined,
      type: form.type,
      timestamp: new Date().toISOString(),
      notes,
      formulaLotId: form.type === 'formula' && activeFormula ? activeFormula.id : undefined
    });

    // Consume scoops from formula lot stock if applicable
    // stockCount is in scoops (măsuri/linguriți), so we consume the exact number used
    if (form.type === 'formula' && activeFormula && this.consumeFormulaFromStock()) {
      const scoops = form.portions;
      this.formulaService.consumePortionsFromLot(activeFormula.id, scoops);
      this.notifyIfHalfBoxOrLess(activeFormula.id);
    }

    this.toast.success(`Alimentare adăugată: ${volumeMl}ml`);
    this.closeQuickFeedingModal();
  }

  openFormulaAssignModal(childId: string, event?: Event) {
    event?.stopPropagation();
    this.childForQuickFeeding.set(childId);
    this.showQuickFeedingModal.set(true);
  }

  unassignFormulaFromChild() {
    const childId = this.childForQuickFeeding();
    if (!childId) return;
    
    const currentFormula = this.formulaService.getActiveFormulaByChild(childId)();
    if (currentFormula) {
      // Remove this child from the formula's usedBy array
      this.formulaService.formulaSignal.update(list => list.map(item => {
        if (item.id === currentFormula.id) {
          const remaining = (item.usedBy || []).filter(cid => cid !== childId);
          return { ...item, usedBy: remaining, lastModified: new Date().toISOString() };
        }
        return item;
      }));
    }
  }

  assignFormulaToChild(formulaId: string) {
    const childId = this.childForQuickFeeding();
    if (!childId) return;
    
    this.formulaService.addChildToFormula(formulaId, childId);
    this.toast.success('Lotul de lapte praf a fost asignat copilului!');
    this.closeQuickFeedingModal();
  }

  getFormulaLabel(formula: any): string {
    return `${formula.brand}${formula.variant ? ' - Variant ' + formula.variant : ''} - ${formula.doseMl}ml/porție`;
  }

  @HostListener('window:popstate', ['$event'])
  onBrowserBackButton(event: Event) {
    // Prevent going back from landing page - push state forward again
    event.preventDefault();
    this.location.forward();
  }

  private clearNavigationHistory() {
    // Replace current URL without query params
    const cleanUrl = window.location.pathname;
    history.replaceState(null, '', cleanUrl);
    
    // Push a new state to act as a barrier
    history.pushState(null, '', cleanUrl);
  }

  ngOnInit() {
    // Clear navigation history - replace all previous entries with landing
    this.clearNavigationHistory();
    
    // Ensure child selection with a small delay for Android compatibility
    this.ensureChildSelection();
    
    // Also verify after a short delay in case storage takes time to load
    setTimeout(() => {
      this.ensureChildSelection();
    }, 100);
    
    // Removed drawer logic: no queryParam-driven drawer opening
    
    // Load useful numbers
    this.usefulNumbers.set(this.storage.getUsefulNumbers());

    // Check for demo mode in URL
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('demo') === 'true' && this.storage.children().length === 0) {
      this.initializeDemo();
    }

    // Restore breastfeeding timer state from localStorage
    this.restoreBreastfeedingTimer();

    // Handle visibility changes (app goes to background/foreground)
    this.visibilityChangeListener = () => this.handleVisibilityChange();
    document.addEventListener('visibilitychange', this.visibilityChangeListener);

    // Check notification permission status at startup
    this.checkNotificationPermission();

    // Load notification interval from localStorage
    const savedInterval = localStorage.getItem('breastfeedingNotificationInterval');
    if (savedInterval) {
      this.breastfeedingNotificationInterval.set(parseInt(savedInterval));
    }

    // Initialize push notifications service
    this.pushNotification.initialize().catch(() => {});

    // Start real-time clock for medication countdown
    this.clockInterval = setInterval(() => {
      this.currentTime.set(new Date());
    }, 1000);

    // Start medication notification check if permission is already granted
    if ('Notification' in window && Notification.permission === 'granted') {
      this.startMedicationNotificationCheck();
    }

    // Load saved notification preference
    const savedMinutesBefore = localStorage.getItem('medicationNotificationMinutesBefore');
    if (savedMinutesBefore) {
      this.medicationNotificationMinutesBefore.set(parseInt(savedMinutesBefore));
    }

    // Load saved medication notifications enabled state
    const savedEnabled = localStorage.getItem('medicationNotificationsEnabled');
    if (savedEnabled !== null) {
      this.medicationNotificationsEnabled.set(savedEnabled === 'true');
    }

    // Load breastfeeding volume calculation mode
    const savedVolumeMode = localStorage.getItem('breastfeedingVolumeMode');
    if (savedVolumeMode && ['time', 'age', 'blend', 'custom'].includes(savedVolumeMode)) {
      this.breastfeedingVolumeMode.set(savedVolumeMode as 'time' | 'age' | 'blend' | 'custom');
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    
    // Clean up event listeners
    if (this.visibilityChangeListener) {
      document.removeEventListener('visibilitychange', this.visibilityChangeListener);
    }
    
    // Clean up intervals
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
    }
    if (this.medicationNotificationCheckInterval) {
      clearInterval(this.medicationNotificationCheckInterval);
    }
    
    setTimeout(() => {
      document.body.style.overflow = 'auto';
    }, 100);
  }

  initializeDemo(): void {
    this.demoData.initializeDemoData();
    this.toast.success('Date demo încărcate! Explorează aplicația 🎉', 5000);
    // Remove demo param from URL
    window.history.replaceState({}, '', window.location.pathname);
  }

  selectChild(childId: string) {
    const prevId = this.selectedChildIdOrActive();
    this.selectedChildId.set(childId);
    this.storage.setActiveChild(childId);
    if (prevId !== childId) {
      this.animateSelectedChild.set(true);
      setTimeout(() => this.animateSelectedChild.set(false), 350);
    }
  }

  toggleChildSleeping(childId: string, event: Event) {
    event.stopPropagation(); // Prevent triggering selectChild when clicking sleep button
    
    // Synchronize with sleep tracking - use service as single source of truth
    if (this.sleepService.isTrackingSleep(childId)) {
      // If tracking, stop it
      const entry = this.sleepService.stopSleepTracking(childId);
      if (entry) {
        this.toast.success(`Somn înregistrat: ${Math.floor(entry.duration / 60)}h ${entry.duration % 60}m`);
      }
    } else {
      // If not tracking, start it
      this.sleepService.startSleepTracking(childId);
    }
  }

  isChildSleeping(childId: string | null): boolean {
    // Check sleep service as single source of truth
    return childId !== null && this.sleepService.isTrackingSleep(childId);
  }

  getSleepDuration(childId: string): string {
    const tracking = this.getActiveSleepTracking(childId);
    if (!tracking || !tracking.startTime) return '0m';
    
    try {
      const startTime = new Date(tracking.startTime);
      const now = new Date(); // Use new Date() directly instead of this.currentTime()
      
      if (isNaN(startTime.getTime()) || isNaN(now.getTime())) {
        return '0m';
      }
      
      const durationMs = now.getTime() - startTime.getTime();
      const totalMinutes = Math.floor(durationMs / 1000 / 60);
      
      if (totalMinutes < 60) {
        return `${totalMinutes}m`;
      } else {
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        return `${hours}h ${minutes}m`;
      }
    } catch (e) {
      return '0m';
    }
  }

  private ensureChildSelection() {
    // Only run if no child is currently selected
    if (this.selectedChildId()) {
      return;
    }

    const children = this.storage.children();
    const activeChild = this.storage.activeChildId();
    
    // Verify that activeChild still exists in children list
    const activeChildExists = activeChild && children.some(c => c.id === activeChild);
    
    if (activeChildExists) {
      this.selectedChildId.set(activeChild);
    } else if (children.length > 0) {
      // If no valid activeChild or it doesn't exist, select first child
      const firstId = children[0].id;
      this.selectedChildId.set(firstId);
      this.storage.setActiveChild(firstId);
    }
  }

  // Use the active diaper lot for the child and decrement stock by 1
  useActiveDiaper() {
    const childId = this.childForQuickDiaper();
    if (!childId) return;

    // If user doesn't want to consume from stock, just close modal
    if (!this.consumeDiaperFromStock()) {
      this.toast.success('Scutec înregistrat (fără consum din stoc).');
      this.closeQuickDiaperModal();
      return;
    }
    
    // Check if there's an active diaper
    const activeDiaper = this.diaperService.getActiveDiaperByChild(childId)();
    if (!activeDiaper) {
      this.toast.warning('Nu există un lot de scutece asignat. Stocul nu va fi afectat.');
      this.closeQuickDiaperModal();
      return;
    }
    
    // Check if stock is already at 0
    if (activeDiaper.stockCount <= 0) {
      const link = this.buildAffiliateLink(activeDiaper);
      this.diaperWarningLink.set(link);
      this.showDiaperWarningModal.set(true);
      this.closeQuickDiaperModal();
      return;
    }
    
    // Decrement the stock
    const res = this.diaperService.decrementActiveDiaper(childId, 1);
    if (res) {
      const remainingStock = res.stockCount;
      
      if (remainingStock === 0) {
        const link = this.buildAffiliateLink(activeDiaper);
        this.diaperWarningLink.set(link);
        this.showDiaperWarningModal.set(true);
      } else if (remainingStock <= 20) {
        this.toast.warning(`⚠️ Atenție! Mai ai doar ${remainingStock} scutece rămase. Ia în considerare să cumperi în curând.`);
      } else {
        this.toast.success('Am scăzut 1 scutec din lotul activ.');
      }
    }
    this.closeQuickDiaperModal();
  }

  closeDiaperWarningModal() {
    this.showDiaperWarningModal.set(false);
    this.diaperWarningLink.set('');
  }

  buyDiapersNow() {
    const link = this.diaperWarningLink();
    if (link) {
      window.open(link, '_blank');
    }
    this.closeDiaperWarningModal();
  }

  private buildAffiliateLink(diaper: any): string {
    const brandLabels: Record<string, string> = {
      'pampers': 'Pampers',
      'pampers-premium': 'Pampers Premium Care',
      'huggies': 'Huggies',
      'libero': 'Libero',
      'lillydoo': 'Lillydoo',
      'other': 'scutece'
    };
    
    const brandLabel = brandLabels[diaper.brand] || 'scutece';
    const child = this.storage.getActiveChild();
    let numericSize = '';
    
    if (child) {
      const weights = this.measurementService.getMeasurementsByType(child.id, 'weight')();
      if (weights.length > 0) {
        const sorted = [...weights].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const weightKg = sorted[0].value;
        
        // Simple size estimation based on weight
        if (weightKg <= 5) numericSize = '1';
        else if (weightKg <= 8) numericSize = '2';
        else if (weightKg <= 10) numericSize = '3';
        else if (weightKg <= 14) numericSize = '4';
        else if (weightKg <= 16) numericSize = '5';
        else numericSize = '6';
      }
    }
    
    const query = `scutece ${brandLabel} ${numericSize}`.trim();
    const encodedQuery = encodeURIComponent(query);
    const emagTarget = `https://www.emag.ro/search/${encodedQuery}`;
    const redirectBase = 'https://l.profitshare.ro/l/15240075';
    return `${redirectBase}?redirect=${encodeURIComponent(emagTarget)}`;
  }

  isChildSelected(childId: string): boolean {
    return this.selectedChildId() === childId;
  }

  get hasChildren() {
    return this.storage.children().length > 0;
  }

  get children() {
    return this.storage.children();
  }

  getDiversificareStatus(childId: string) {
    const child = this.storage.getChild(childId);
    if (!child) return { readiness: 'too-early' as const, ageMonths: 0 };

    const birth = new Date(child.birthDate);
    const now = new Date();
    const ageMonths = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));

    const record = this.diversificareService.getChildDiversificareRecord(childId);

    if (record?.startedAt) {
      return { readiness: 'started' as const, ageMonths };
    }

    if (ageMonths >= 4) {
      return { readiness: 'ready' as const, ageMonths };
    }

    return { readiness: 'too-early' as const, ageMonths };
  }

  getRecommendedStartDate(childId: string): string {
    const child = this.storage.getChild(childId);
    if (!child) return '';
    const birth = new Date(child.birthDate);
    const recommendedStart = new Date(birth.getTime() + 4 * 30 * 24 * 60 * 60 * 1000);
    return recommendedStart.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  startJourney() {
    if (this.babyName && this.birthDate && this.babySex) {
      const child = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2),
        name: this.babyName,
        birthDate: this.birthDate,
        sex: this.babySex,
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString()
      };
      this.storage.addChild(child);
      this.storage.setActiveChild(child.id);
      this.babyName = '';
      this.birthDate = new Date().toISOString().split('T')[0];
      this.babySex = 'male';
      this.modal.closeAddChild();
      // No automatic redirect - user stays on landing page to choose action
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        window.scrollTo(0, 0);
      }
    }
  }

  openDeleteChild(child: Child, event?: Event) {
    event?.stopPropagation();
    this.childPendingDelete.set(child);
    this.modal.openDeleteChild();
  }

  confirmDeleteChild() {
    const child = this.childPendingDelete();
    if (!child) return;
    this.storage.deleteChild(child.id);
    
    // Delete all related data
    this.sleepService.deleteByChild(child.id);
    this.developmentService.deleteByChild(child.id);
    this.treatmentService.deleteByChild(child.id);
    
    if (this.selectedChildId() === child.id) {
      this.selectedChildId.set(null);
    }
    this.modal.closeDeleteChild();
    this.showChildDrawer.set(false);
    this.childPendingDelete.set(null);

    // Smoothly scroll to top after delete for better UX
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      // Fallback for environments without smooth behavior support
      window.scrollTo(0, 0);
    }
  }

  cancelDelete() {
    this.childPendingDelete.set(null);
    this.modal.closeDeleteChild();
  }

  handleCloseAddChild() {
    this.modal.closeAddChild();
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      window.scrollTo(0, 0);
    }
  }

  closeChildDrawer() {
    this.router.navigate(['/'], { queryParams: {} }).then(() => {
      this.showChildDrawer.set(false);
      this.selectedChildId.set(null);
      this.storage.setActiveChild(null);
    });
  }

  startDrag(event: MouseEvent | TouchEvent) {
    this.isDragging = true;
    this.dragStartY = event instanceof MouseEvent ? event.clientY : event.touches[0].clientY;
    
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!this.isDragging) return;
      const currentY = e instanceof MouseEvent ? e.clientY : e.touches[0].clientY;
      const deltaY = currentY - this.dragStartY;
      
      // Only allow dragging down
      if (deltaY > 0) {
        const drawer = document.querySelector('.child-drawer') as HTMLElement;
        if (drawer) {
          drawer.style.transform = `translateY(${deltaY}px)`;
        }
      }
    };
    
    const onEnd = (e: MouseEvent | TouchEvent) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      
      const currentY = e instanceof MouseEvent ? e.clientY : (e as TouchEvent).changedTouches[0].clientY;
      const deltaY = currentY - this.dragStartY;
      
      const drawer = document.querySelector('.child-drawer') as HTMLElement;
      if (drawer) {
        // If dragged down more than 100px, close the drawer
        if (deltaY > 100) {
          this.closeChildDrawer();
        }
        // Reset transform
        drawer.style.transform = '';
      }
      
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onEnd);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
    };
    
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd);
    document.addEventListener('touchmove', onMove);
    document.addEventListener('touchend', onEnd);
  }

  selectChildAndNavigate() {
    const childId = this.selectedChildIdOrActive();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/timeline'], { queryParams: { drawer: 'open' } });
  }

  navigateToMeasurements() {
    if (!this.auth.user()) {
      this.router.navigate(['/login']);
      return;
    }
    if (!this.auth.hasProAccess()) {
      this.router.navigate(['/upgrade'], { queryParams: { from: '/measurements' } });
      return;
    }
    const childId = this.selectedChildIdOrActive();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/measurements'], { queryParams: { drawer: 'open' } });
  }

  navigateToDiversificare() {
    if (!this.auth.user()) {
      this.router.navigate(['/login']);
      return;
    }
    if (!this.auth.hasProAccess()) {
      this.router.navigate(['/upgrade'], { queryParams: { from: '/diversificare' } });
      return;
    }
    const childId = this.selectedChildIdOrActive();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/diversificare'], { queryParams: { drawer: 'open' } });
  }

  navigateToTeething() {
    if (!this.auth.user()) {
      this.router.navigate(['/login']);
      return;
    }
    if (!this.auth.hasProAccess()) {
      this.router.navigate(['/upgrade'], { queryParams: { from: '/teething' } });
      return;
    }
    const childId = this.selectedChildIdOrActive();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/teething'], { queryParams: { drawer: 'open' } });
  }

  navigateToFeeding() {
    if (!this.auth.user()) {
      this.router.navigate(['/login']);
      return;
    }
    if (!this.auth.hasProAccess()) {
      this.router.navigate(['/upgrade'], { queryParams: { from: '/feeding' } });
      return;
    }
    const childId = this.selectedChildIdOrActive();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/feeding'], { queryParams: { drawer: 'open' } });
  }

  navigateToSleeping() {
    const childId = this.selectedChildIdOrActive();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/sleeping'], { queryParams: { drawer: 'open' } });
  }

  navigateToTreatments() {
    const childId = this.selectedChildIdOrActive();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/treatments'], { queryParams: { drawer: 'open' } });
  }

  isTrackingSleep(childId: string): boolean {
    // Use sleep service as single source of truth
    return this.sleepService.isTrackingSleep(childId);
  }

  getActiveSleepTracking(childId: string): { childId: string; startTime: string } | null {
    return this.sleepService.getActiveTracking(childId);
  }

  toggleSleepTracking(childId: string, event: Event): void {
    event.stopPropagation();

    if (this.sleepService.isTrackingSleep(childId)) {
      // Stop tracking
      const entry = this.sleepService.stopSleepTracking(childId);
      if (entry) {
        this.toast.success(`Somn înregistrat: ${Math.floor(entry.duration / 60)}h ${entry.duration % 60}m`);
      }
    } else {
      // Start tracking
      this.sleepService.startSleepTracking(childId);
    }
  }

  navigateToDevelopment() {
    if (!this.auth.user()) {
      this.router.navigate(['/login']);
      return;
    }
    if (!this.auth.hasProAccess()) {
      this.router.navigate(['/upgrade'], { queryParams: { from: '/development' } });
      return;
    }
    const childId = this.selectedChildIdOrActive();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/development'], { queryParams: { drawer: 'open' } });
  }

  navigateToExport() {
    if (!this.auth.user()) {
      this.router.navigate(['/login']);
      return;
    }
    if (!this.auth.hasProAccess()) {
      this.router.navigate(['/upgrade'], { queryParams: { from: '/export-pdf' } });
      return;
    }
    const childId = this.selectedChildIdOrActive();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/export-pdf'], { queryParams: { childId, drawer: 'open' } });
  }

  navigateEnsuringActiveChild(route: string, event?: Event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    let childId = this.selectedChildId();
    const children = this.storage.children();
    if (!childId && children.length > 0) {
      childId = children[0].id;
      this.selectedChildId.set(childId);
    }
    if (childId) {
      this.storage.setActiveChild(childId);
    }
    this.router.navigate([route]);
  }

  handleProNav(event: Event, route: string) {
    if (this.auth.hasProAccess()) return;
    event.preventDefault();
    if (!this.auth.user()) {
      this.router.navigate(['/login']);
      return;
    }
    this.router.navigate(['/upgrade'], { queryParams: { from: route } });
  }

  // Useful Numbers Management
  openEditNumbersModal() {
    this.modal.closePhoneNumbers();
    this.modal.openEditPhoneNumbers();
    this.resetNumberForm();
  }

  closeEditNumbersModal() {
    this.modal.closeEditPhoneNumbers();
    this.editingNumber.set(null);
    this.resetNumberForm();
  }

  resetNumberForm() {
    this.newNumberTitle = '';
    this.newNumberPhone = '';
    this.newNumberCategory = 'other';
    this.newNumberColor = 'blue';
    this.editingNumber.set(null);
  }

  startEditingNumber(number: UsefulNumber) {
    this.editingNumber.set(number);
    this.newNumberTitle = number.title;
    this.newNumberPhone = number.number;
    this.newNumberCategory = number.category;
    this.newNumberColor = number.colorClass;
  }

  saveNumber() {
    if (!this.newNumberTitle.trim() || !this.newNumberPhone.trim()) {
      return;
    }

    const editing = this.editingNumber();
    if (editing) {
      this.storage.updateUsefulNumber(editing.id, {
        title: this.newNumberTitle,
        number: this.newNumberPhone,
        category: this.newNumberCategory,
        colorClass: this.newNumberColor
      });
    } else {
      this.storage.addUsefulNumber({
        title: this.newNumberTitle,
        number: this.newNumberPhone,
        category: this.newNumberCategory,
        colorClass: this.newNumberColor,
        isCustom: true
      });
    }

    this.usefulNumbers.set(this.storage.getUsefulNumbers());
    this.resetNumberForm();
  }

  deleteNumber(id: string) {
    if (confirm('Sigur vrei să ștergi acest număr?')) {
      this.storage.deleteUsefulNumber(id);
      this.usefulNumbers.set(this.storage.getUsefulNumbers());
    }
  }

  resetToDefaults() {
    if (confirm('Sigur vrei să resetezi numerele la valorile implicite?')) {
      this.storage.resetUsefulNumbers();
      this.usefulNumbers.set(this.storage.getUsefulNumbers());
    }
  }

  getColorClasses(colorClass: string): string {
    const colors: { [key: string]: string } = {
      'red': 'from-red-50 to-red-100/50 border-red-200 text-red-600 text-red-700',
      'purple': 'from-purple-50 to-purple-100/50 border-purple-200 text-purple-600 text-purple-700',
      'blue': 'from-blue-50 to-blue-100/50 border-blue-200 text-blue-600 text-blue-700',
      'amber': 'from-amber-50 to-amber-100/50 border-amber-200 text-amber-600 text-amber-700',
      'green': 'from-green-50 to-green-100/50 border-green-200 text-green-600 text-green-700',
      'pink': 'from-pink-50 to-pink-100/50 border-pink-200 text-pink-600 text-pink-700'
    };
    return colors[colorClass] || colors['blue'];
  }

  moveNumberUp(id: string) {
    const numbers = this.usefulNumbers();
    const index = numbers.findIndex(n => n.id === id);
    if (index > 0) {
      const newNumbers = [...numbers];
      [newNumbers[index - 1], newNumbers[index]] = [newNumbers[index], newNumbers[index - 1]];
      this.storage.saveUsefulNumbers(newNumbers);
      this.usefulNumbers.set(newNumbers);
    }
  }

  moveNumberDown(id: string) {
    const numbers = this.usefulNumbers();
    const index = numbers.findIndex(n => n.id === id);
    if (index < numbers.length - 1) {
      const newNumbers = [...numbers];
      [newNumbers[index], newNumbers[index + 1]] = [newNumbers[index + 1], newNumbers[index]];
      this.storage.saveUsefulNumbers(newNumbers);
      this.usefulNumbers.set(newNumbers);
    }
  }

  getNumberIndex(id: string): number {
    return this.usefulNumbers().findIndex(n => n.id === id);
  }

  // Edit Child Name
  startEditingChildName(child: Child) {
    this.childEditingName.set(child);
    this.editChildNameValue = child.name;
    this.editChildBirthDate = child.birthDate;
    this.modal.openEditChild();
  }

  saveChildName() {
    const child = this.childEditingName();
    if (!child || !this.editChildNameValue.trim() || !this.editChildBirthDate.trim()) {
      return;
    }

    const newBirthDate = this.editChildBirthDate.trim();
    const oldBirthDate = child.birthDate;

    // If birth date is changing, validate all existing records
    if (newBirthDate !== oldBirthDate) {
      const newBirthDateTime = new Date(newBirthDate).getTime();
      const invalidRecords: string[] = [];

      // Check measurements
      const measurements = this.measurementService.getAllMeasurements()();
      const childMeasurements = measurements.filter(m => m.childId === child.id);
      const invalidMeasurements = childMeasurements.filter(m => {
        const recordDate = typeof m.date === 'string' ? new Date(m.date) : m.date;
        return recordDate.getTime() < newBirthDateTime;
      });
      if (invalidMeasurements.length > 0) {
        invalidRecords.push(`${invalidMeasurements.length} măsurători`);
      }

      // Check feedings
      const feedings = this.feedingService.getFeedingsByChild(child.id)();
      const invalidFeedings = feedings.filter(f => {
        const recordDate = new Date(f.timestamp);
        return recordDate.getTime() < newBirthDateTime;
      });
      if (invalidFeedings.length > 0) {
        invalidRecords.push(`${invalidFeedings.length} hrăniri`);
      }

      // Check diapers - look at diaper changes (timestamp field)
      const diaperChanges = this.diaperService.allDiaperChanges()
        .filter((d: { childId: string; timestamp: string }) => d.childId === child.id);
      const invalidDiaperChanges = diaperChanges.filter((d: { timestamp: string }) => {
        const recordDate = new Date(d.timestamp);
        return recordDate.getTime() < newBirthDateTime;
      });
      if (invalidDiaperChanges.length > 0) {
        invalidRecords.push(`${invalidDiaperChanges.length} scutece`);
      }

      // Check sleep records
      const sleepRecords = this.sleepService.getSleepByChild(child.id)();
      const invalidSleep = sleepRecords.filter((s: { date: string; startTime: string }) => {
        // Combine date and startTime to get the full timestamp
        const recordDate = new Date(`${s.date}T${s.startTime}`);
        return recordDate.getTime() < newBirthDateTime;
      });
      if (invalidSleep.length > 0) {
        invalidRecords.push(`${invalidSleep.length} somn`);
      }

      // If there are invalid records, show error and don't save
      if (invalidRecords.length > 0) {
        const recordsList = invalidRecords.join(', ');
        this.modal.openError(
          'Nu se poate modifica data nașterii',
          `Există ${recordsList} cu date înainte de noua dată a nașterii (${new Date(newBirthDate).toLocaleDateString('ro-RO', { day: '2-digit', month: 'long', year: 'numeric' })}). Șterge sau modifică aceste înregistrări mai întâi.`
        );
        return;
      }
    }

    this.storage.updateChild(child.id, {
      ...child,
      name: this.editChildNameValue.trim(),
      birthDate: newBirthDate
    });

    this.modal.closeEditChild();
    this.childEditingName.set(null);
    this.editChildNameValue = '';
    this.editChildBirthDate = '';
  }

  closeEditChildNameModal() {
    this.modal.closeEditChild();
    this.childEditingName.set(null);
    this.editChildNameValue = '';
    this.editChildBirthDate = '';
  }

  // PWA Push Notifications
  private showBreastfeedingNotification(message: string) {
    // Check if Notifications API is available and permission granted
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('👶 BebelulMeu', {
        body: message,
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-192x192.png',
        tag: 'breastfeeding-timer',
        requireInteraction: false
      });
    }
  }

  // Request notification permission
  requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          this.toast.success('✅ Notificări push activate!', 3000);
        }
      });
    }
  }

  // Check notification permission at startup
  private checkNotificationPermission() {
    if ('Notification' in window) {
      const permission = Notification.permission;
    }
  }

  // Update breastfeeding notification interval
  updateNotificationInterval(minutes: number) {
    this.breastfeedingNotificationInterval.set(minutes);
    localStorage.setItem('breastfeedingNotificationInterval', minutes.toString());
    this.toast.success(`✅ Interval notificare: ${minutes} minute`, 3000);
  }

  // Medication dose tracking
  currentTime = signal(new Date());
  selectedDoseInfo = signal<{
    childId: string;
    childName: string;
    treatment: any;
    nextDoseTime: Date;
    medicineUnit?: string;
  } | null>(null);

  getNextMedicationDose(childId: string) {
    const treatments = this.treatmentService.getTreatmentsByChild(childId)();
    const activeTreatments = treatments.filter(t => t.status === 'active');
    
    if (activeTreatments.length === 0) return null;

    let nextDose: { treatment: any; nextDoseTime: Date } | null = null;

    for (const treatment of activeTreatments) {
      const nextDoseTime = this.calculateNextDoseTime(treatment);
      if (nextDoseTime && (!nextDose || nextDoseTime < nextDose.nextDoseTime)) {
        nextDose = { treatment, nextDoseTime };
      }
    }

    if (!nextDose) return null;

    const medicine = this.medicineService.getAll()().find(m => m.name === nextDose.treatment.medicineName);
    const medicineUnit = medicine?.unit || 'doze';

    return {
      medicineName: nextDose.treatment.medicineName,
      dosage: nextDose.treatment.dosage,
      condition: nextDose.treatment.condition,
      medicineUnit: medicineUnit,
      nextDoseTime: nextDose.nextDoseTime,
      treatment: nextDose.treatment
    };
  }

  calculateNextDoseTime(treatment: any): Date | null {
    const doses = this.treatmentService.getDosesByTreatment(treatment.id)();
    const lastDose = doses.length > 0 
      ? doses.sort((a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime())[0]
      : null;

    // If no doses taken yet, the next dose is the start date
    if (!lastDose) {
      const startDate = new Date(treatment.startDate);
      const now = new Date();
      
      // If start date is in the future, that's when the first dose should be
      if (startDate.getTime() > now.getTime()) {
        return startDate;
      }
      
      // If start date is in the past, calculate based on frequency from start date
    }

    const baseTime = lastDose ? new Date(lastDose.takenAt) : new Date(treatment.startDate);
    const nextDose = new Date(baseTime);

    switch (treatment.frequency) {
      case 'once':
        return null;
      case 'daily':
        nextDose.setDate(nextDose.getDate() + 1);
        break;
      case 'twice-daily':
        nextDose.setHours(nextDose.getHours() + 12);
        break;
      case 'three-times-daily':
        nextDose.setHours(nextDose.getHours() + 8);
        break;
      case 'four-times-daily':
        nextDose.setHours(nextDose.getHours() + 6);
        break;
      case 'every-6h':
        nextDose.setHours(nextDose.getHours() + 6);
        break;
      case 'every-8h':
        nextDose.setHours(nextDose.getHours() + 8);
        break;
      case 'every-12h':
        nextDose.setHours(nextDose.getHours() + 12);
        break;
      case 'weekly':
        nextDose.setDate(nextDose.getDate() + 7);
        break;
      case 'custom':
        if (treatment.customMinutes) {
          nextDose.setMinutes(nextDose.getMinutes() + treatment.customMinutes);
        } else {
          return null;
        }
        break;
      case 'as-needed':
        return null;
      default:
        return null;
    }

    return nextDose;
  }

  formatTimeUntilDose(nextDoseTime: Date): string {
    const now = this.currentTime();
    const diff = nextDoseTime.getTime() - now.getTime();

    if (diff <= 0) return 'Acum!';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) {
      return `în ${hours}h ${minutes}m`;
    } else {
      return `în ${minutes}m`;
    }
  }

  openDoseModal(childId: string, event: Event) {
    event.stopPropagation();
    const child = this.children.find((c: Child) => c.id === childId);
    const doseInfo = this.getNextMedicationDose(childId);
    
    if (child && doseInfo) {
      // Get medicine unit
      const medicine = this.medicineService.getAll()().find(m => m.name === doseInfo.treatment.medicineName);
      const unit = medicine?.unit || '';
      
      this.selectedDoseInfo.set({
        childId: child.id,
        childName: child.name,
        treatment: doseInfo.treatment,
        nextDoseTime: doseInfo.nextDoseTime,
        medicineUnit: unit
      });
    }
  }

  closeDoseModal() {
    this.selectedDoseInfo.set(null);
  }

  administreDose() {
    const info = this.selectedDoseInfo();
    if (!info) return;

    // Get the date when the dose will be recorded (now)
    const doseDateTime = new Date().toISOString();

    // Prepare medicine check/deduction data
    let medicineToUpdate: any = null;
    let dosageNumber = 0;

    // Check medicine availability and expiration before recording dose (only if consuming from stock)
    if (info.treatment.medicineId && this.consumeMedicineFromStock()) {
      medicineToUpdate = this.medicineService.getAll()().find(m => m.id === info.treatment.medicineId) || null;

      if (medicineToUpdate) {
        dosageNumber = parseFloat(info.treatment.dosage) || 1;

        // Check if medicine is expired and set opened date if missing
        let medicineOpenedAt = medicineToUpdate.openedAt;
        if (!medicineToUpdate.openedAt) {
          medicineOpenedAt = doseDateTime;
          this.medicineService.updateMedicine(medicineToUpdate.id, { openedAt: medicineOpenedAt });
          medicineToUpdate = { ...medicineToUpdate, openedAt: medicineOpenedAt };
        }

        if (medicineOpenedAt) {
          const expirationDate = new Date(medicineOpenedAt);
          expirationDate.setDate(expirationDate.getDate() + medicineToUpdate.shelfLifeDays);
          if (new Date() > expirationDate) {
            this.toast.error('❌ Medicamentul a expirat! Nu poate fi administrat.');
            return;
          }
        }

        // Validate stock before adding dose
        if (medicineToUpdate.quantity < dosageNumber) {
          this.toast.error(
            `❌ Stoc insuficient de "${medicineToUpdate.name}"! Disponibil: ${medicineToUpdate.quantity}, Necesar: ${dosageNumber}`,
            4000
          );
          return;
        }
      }
    }

    // If we didn't pre-validate (e.g., user chose not to consume from stock), still ensure medicine is not expired
    if (info.treatment.medicineId && (!medicineToUpdate || !this.consumeMedicineFromStock())) {
      const medicine = this.medicineService.getAll()().find(m => m.id === info.treatment.medicineId);
      if (medicine) {
        let medicineOpenedAt = medicine.openedAt;

        if (!medicine.openedAt) {
          medicineOpenedAt = doseDateTime;
          this.medicineService.updateMedicine(medicine.id, { openedAt: medicineOpenedAt });
        }

        if (medicineOpenedAt) {
          const expirationDate = new Date(medicineOpenedAt);
          expirationDate.setDate(expirationDate.getDate() + medicine.shelfLifeDays);
          if (new Date() > expirationDate) {
            this.toast.error('❌ Medicamentul a expirat! Nu poate fi administrat.');
            return;
          }
        }
      }
    }

    this.treatmentService.addDose({
      treatmentId: info.treatment.id,
      childId: info.childId,
      takenAt: doseDateTime,
      dosage: info.treatment.dosage,
      notes: '',
      skipped: false
    });

    // Update medicine stock by medicineId (only if consuming from own stock and we found the medicine)
    if (this.consumeMedicineFromStock() && medicineToUpdate) {
      this.medicineService.updateMedicine(medicineToUpdate.id, { quantity: Math.max(0, medicineToUpdate.quantity - dosageNumber) });
    }

    this.toast.success('✅ Doză administrată!');
    this.closeDoseModal();
  }

  // Medication dose notifications
  private medicationCheckInterval: any = null;
  medicationNotificationMinutesBefore = signal(5); // Notificare 5 minute înainte
  medicationNotificationsEnabled = signal(true);

  private startMedicationNotificationCheck() {
    // Check every minute for upcoming doses
    this.medicationCheckInterval = setInterval(() => {
      this.checkAndNotifyUpcomingDoses();
    }, 60000); // Check every minute
  }

  private checkAndNotifyUpcomingDoses() {
    // Don't check if notifications are disabled
    if (!this.medicationNotificationsEnabled()) return;

    const children = this.children;
    
    children.forEach(child => {
      const nextDose = this.getNextMedicationDose(child.id);
      if (!nextDose) return;

      const now = this.currentTime();
      const minutesBefore = this.medicationNotificationMinutesBefore();
      const notificationTime = new Date(nextDose.nextDoseTime.getTime() - minutesBefore * 60000);

      // If current time is within 1 minute before notification time and haven't notified yet
      if (now >= notificationTime && now < new Date(nextDose.nextDoseTime.getTime() + 60000)) {
        this.sendMedicationNotification(child.name, nextDose);
      }
    });
  }

  private sendMedicationNotification(childName: string, doseInfo: any) {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('💊 Medicament pentru ' + childName, {
        body: `${doseInfo.medicineName} - ${doseInfo.dosage}`,
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-192x192.png',
        tag: `medication-${doseInfo.treatment.id}`,
        requireInteraction: true
      });
    }
  }

  requestMedicationNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          this.toast.success('✅ Notificări pentru medicamente activate!', 3000);
          this.startMedicationNotificationCheck();
        }
      });
    }
  }

  setMedicationNotificationBefore(minutes: number) {
    this.medicationNotificationMinutesBefore.set(minutes);
    localStorage.setItem('medicationNotificationMinutesBefore', minutes.toString());
    this.toast.success(`✅ Notificări setate pentru ${minutes} minute înainte`, 3000);
  }

  getUnitIconSVGForDose(unit: string): SafeHtml {
    const svgs: { [key: string]: string } = {
      'ml': `<svg viewBox="0 0 24 24" width="24" height="24" style="margin: 0 auto; color: #7e22ce;"><defs><linearGradient id="liquidGradient2" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" style="stop-color:#7e22ce;stop-opacity:0.3" /><stop offset="100%" style="stop-color:#7e22ce;stop-opacity:1" /></linearGradient></defs><path d="M7 2h10c0.55 0 1 0.45 1 1v3c0 0.55-0.45 1-1 1H8c-0.55 0-1-0.45-1-1V3c0-0.55 0.45-1 1-1Z" fill="#7e22ce" opacity="0.4"/><path d="M8 6c-0.55 0-1 0.45-1 1v10c0 1.66 1.34 3 3 3h4c1.66 0 3-1.34 3-3V7c0-0.55-0.45-1-1-1H8Z" fill="url(#liquidGradient2)"/><path d="M10 10h4M10 13h4" stroke="#7e22ce" stroke-width="0.8" opacity="0.5"/></svg>`,
      'comprimate': `<svg viewBox="0 0 24 24" width="24" height="24" style="margin: 0 auto;"><rect x="3" y="3" width="18" height="18" rx="2.5" ry="2.5" fill="none" stroke="#7e22ce" stroke-width="1.2"/><circle cx="8" cy="8" r="1.8" fill="#7e22ce"/><circle cx="12" cy="8" r="1.8" fill="#7e22ce"/><circle cx="16" cy="8" r="1.8" fill="#7e22ce"/><circle cx="8" cy="12" r="1.8" fill="#7e22ce"/><circle cx="12" cy="12" r="1.8" fill="#7e22ce"/><circle cx="16" cy="12" r="1.8" fill="#7e22ce"/><circle cx="8" cy="16" r="1.8" fill="#7e22ce"/><circle cx="12" cy="16" r="1.8" fill="#7e22ce"/><circle cx="16" cy="16" r="1.8" fill="#7e22ce"/></svg>`,
      'capsule': `<svg viewBox="0 0 24 24" width="24" height="24" style="margin: 0 auto;"><defs><linearGradient id="capsuleGradient2" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" style="stop-color:#7e22ce;stop-opacity:0.6" /><stop offset="50%" style="stop-color:#7e22ce;stop-opacity:1" /><stop offset="100%" style="stop-color:#7e22ce;stop-opacity:0.6" /></linearGradient></defs><path d="M5 11c0-1.66 1.34-3 3-3h8c1.66 0 3 1.34 3 3s-1.34 3-3 3H8c-1.66 0-3-1.34-3-3Z" fill="url(#capsuleGradient2)"/><ellipse cx="8" cy="11" rx="1.5" ry="2.5" fill="#7e22ce" opacity="0.3"/></svg>`,
      'plicuri': `<svg viewBox="0 0 24 24" width="24" height="24" style="margin: 0 auto;"><g transform="translate(12, 12) rotate(-25) translate(-12, -12)"><rect x="4" y="7" width="16" height="10" rx="1" ry="1" fill="#7e22ce" opacity="0.8"/><path d="M4 7l8 5 8-5" stroke="#7e22ce" stroke-width="1" fill="none" stroke-linecap="round"/></g></svg>`,
      'doze': `<svg viewBox="0 0 24 24" width="24" height="24" style="margin: 0 auto;"><defs><linearGradient id="spoonGradient2" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" style="stop-color:#7e22ce;stop-opacity:0.5" /><stop offset="100%" style="stop-color:#7e22ce;stop-opacity:1" /></linearGradient></defs><path d="M6 9c0-1.5 1.34-2.7 3-2.7 1.66 0 3 1.2 3 2.7s-1.34 2.7-3 2.7c-1.66 0-3-1.2-3-2.7Z" fill="url(#spoonGradient2)"/><path d="M9 12v7c0 0.55-0.45 1-1 1s-1-0.45-1-1v-7h2Z" fill="#7e22ce" opacity="0.6"/><circle cx="9" cy="8.5" r="0.6" fill="#7e22ce" opacity="0.4"/></svg>`
    };
    const svg = svgs[unit] || `<svg viewBox="0 0 24 24" width="24" height="24" style="margin: 0 auto;"><circle cx="7" cy="8" r="3" fill="#7e22ce"/><path d="M17 8c0-1.66-1.34-3-3-3-1.65 0-3 1.34-3 3 0 1.66 1.35 3 3 3 1.66 0 3-1.34 3-3zM10 12H5c-2.76 0-5 2.24-5 5v7h20v-7c0-2.76-2.24-5-5-5h-5z" fill="#7e22ce"/>`;
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  }
}
