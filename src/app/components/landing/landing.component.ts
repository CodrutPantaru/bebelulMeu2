import { CommonModule } from "@angular/common";
import { Component, inject, signal, computed, OnInit, HostListener } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterModule, ActivatedRoute } from "@angular/router";
import { Location } from "@angular/common";
import { StorageService } from "../../services/storage.service";
import { Child } from "../../models/child.model";
import { UsefulNumber } from "../../models/useful-number.model";
import { DiversificareService } from "../../services/diversificare.service";
import { MedicineService } from "../../services/medicine.service";
import { MeasurementService } from "../../services/measurement.service";
import { DiaperService } from "../../services/diaper.service";
import { FormulaService } from "../../services/formula.service";
import { SleepService } from "../../services/sleep.service";
import { Header } from "../header/header";
import { AuthService } from "../../services/auth.service";
import { ToastService } from "../../services/toast.service";
import { ModalService } from "../../services/modal.service";
import { DemoDataService } from "../../services/demo-data.service";
import { buildAffiliateLink } from "../../config/affiliate.config";
import { ModalLayoutComponent } from "../shared/modal-layout/modal-layout.component";

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, ModalLayoutComponent],
  templateUrl: './landing.html',
  styleUrls: ['./landing.css']
})
export class LandingComponent implements OnInit {
  private storage = inject(StorageService);
  private diversificareService = inject(DiversificareService);
  router = inject(Router);
  private route = inject(ActivatedRoute);
  private location = inject(Location);
  private medicineService = inject(MedicineService);
  private measurementService = inject(MeasurementService);
  private diaperService = inject(DiaperService);
  private formulaService = inject(FormulaService);
  private sleepService = inject(SleepService);
  private toast = inject(ToastService);
  private demoData = inject(DemoDataService);
  auth = inject(AuthService);
  modal = inject(ModalService);

  babyName = '';
  birthDate = new Date().toISOString().split('T')[0];
  babySex: 'male' | 'female' = 'male';
  showChildDrawer = signal(false);
  selectedChildId = signal<string | null>(null);
  childPendingDelete = signal<Child | null>(null);
  childEditingName = signal<Child | null>(null);
  editChildNameValue = '';
  editChildBirthDate = '';
  showDiaperWarningModal = signal(false);
  diaperWarningLink = signal('');
  showDiaperAssignModal = signal(false);
  childForDiaperAssign = signal<string | null>(null);
  usefulNumbers = signal<UsefulNumber[]>([]);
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

  childForDelete = computed(() => {
    return this.selectedChild() ?? this.storage.getActiveChild() ?? null;
  });

  medsExpiringSoon = computed(() =>
    this.medicineService
      .getAll()()
      .some(m => m.status !== 'expired' && this.medicineService.expiresInDays(m) <= 3)
  );

  diapersLowSoon = computed(() => {
    const list = this.diaperService.allDiapers();
    return list.some(d => d.stockCount > 0 && this.diaperService.calculateDaysUntilRestock(d.stockCount, d.avgDailyUsage) <= 7);
  });

  formulaLowSoon = computed(() => {
    const list = this.formulaService.allFormula();
    return list.some(f => f.stockCount > 0 && this.formulaService.calculateDaysUntilRestock(f.stockCount, f.avgDailyUsage) <= 3);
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

  isDemo = false;

  isAddChildFormValid(): boolean {
    return this.babyName.trim().length > 0 && this.birthDate.trim().length > 0;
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
    
    // Restore previously selected child from storage
    const activeChild = this.storage.activeChildId();
    if (activeChild) {
      this.selectedChildId.set(activeChild);
    }
    
    // Check if drawer should be open from query params
    this.route.queryParams.subscribe(params => {
      if (params['drawer'] === 'open' && activeChild) {
        this.showChildDrawer.set(true);
        // Clean up query params after opening
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {},
          queryParamsHandling: 'merge',
          replaceUrl: true
        });
      }
    });
    
    // Load useful numbers
    this.usefulNumbers.set(this.storage.getUsefulNumbers());

    // Check for demo mode in URL
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('demo') === 'true' && this.storage.children().length === 0) {
      this.initializeDemo();
    }
  }

  initializeDemo(): void {
    this.demoData.initializeDemoData();
    this.toast.success('Date demo încărcate! Explorează aplicația 🎉', 5000);
    // Remove demo param from URL
    window.history.replaceState({}, '', window.location.pathname);
  }

  selectChild(childId: string) {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { drawer: 'open' },
      queryParamsHandling: 'merge',
      replaceUrl: true
    }).then(() => {
    this.selectedChildId.set(childId);
    this.storage.setActiveChild(childId);
    this.showChildDrawer.set(true);
    });

  }

  // Use the active diaper lot for the child and decrement stock by 1
  useActiveDiaper(childId: string, event?: Event) {
    event?.stopPropagation();
    
    // Check if there's an active diaper first
    const activeDiaper = this.diaperService.getActiveDiaperByChild(childId)();
    if (!activeDiaper) {
      this.toast.info('Nu există un lot de scutece activ. Marchează unul în pagina Scutece.');
      return;
    }
    
    // Check if stock is already at 0
    if (activeDiaper.stockCount <= 0) {
      const link = this.buildAffiliateLink(activeDiaper);
      this.diaperWarningLink.set(link);
      this.showDiaperWarningModal.set(true);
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
    if (this.selectedChildId() === child.id) {
      this.selectedChildId.set(null);
    }
    this.modal.closeDeleteChild();
    this.showChildDrawer.set(false);
    this.childPendingDelete.set(null);
  }

  cancelDelete() {
    this.childPendingDelete.set(null);
    this.modal.closeDeleteChild();
  }

  closeChildDrawer() {
    this.router.navigate(['/'], { queryParams: {} }).then(() => {
      this.showChildDrawer.set(false);
      this.selectedChildId.set(null);
      this.storage.setActiveChild(null);
    });

  }

  selectChildAndNavigate() {
    const childId = this.selectedChildId();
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
    const childId = this.selectedChildId();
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
    const childId = this.selectedChildId();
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
    const childId = this.selectedChildId();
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
    const childId = this.selectedChildId();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/feeding'], { queryParams: { drawer: 'open' } });
  }

  navigateToSleeping() {
    const childId = this.selectedChildId();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/sleeping'], { queryParams: { drawer: 'open' } });
  }

  isTrackingSleep(childId: string): boolean {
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
    const childId = this.selectedChildId();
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
    const childId = this.selectedChildId();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/export-pdf'], { queryParams: { childId, drawer: 'open' } });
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

    this.storage.updateChild(child.id, {
      ...child,
      name: this.editChildNameValue.trim(),
      birthDate: this.editChildBirthDate.trim()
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
}
