import { CommonModule } from "@angular/common";
import { Component, inject, signal, computed, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterModule } from "@angular/router";
import { StorageService } from "../../services/storage.service";
import { Child } from "../../models/child.model";
import { DiversificareService } from "../../services/diversificare.service";
import { MedicineService } from "../../services/medicine.service";
import { DiaperService } from "../../services/diaper.service";
import { FormulaService } from "../../services/formula.service";
import { Header } from "../header/header";
import { AuthService } from "../../services/auth.service";
import { buildAffiliateLink } from "../../config/affiliate.config";

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header],
  templateUrl: './landing.html',
  styleUrls: ['./landing.css']
})
export class LandingComponent implements OnInit {
  private storage = inject(StorageService);
  private diversificareService = inject(DiversificareService);
  private router = inject(Router);
  private medicineService = inject(MedicineService);
  private diaperService = inject(DiaperService);
  private formulaService = inject(FormulaService);
  auth = inject(AuthService);

  babyName = '';
  birthDate = '';
  babySex: 'male' | 'female' = 'male';
  showAddChildModal = signal(false);
  showDeleteChildModal = signal(false);
  showChildDrawer = signal(false);
  selectedChildId = signal<string | null>(null);
  childPendingDelete = signal<Child | null>(null);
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

  ngOnInit() {
    // Restore previously selected child from storage
    const activeChild = this.storage.activeChildId();
    if (activeChild) {
      this.selectedChildId.set(activeChild);
    }
  }

  selectChild(childId: string) {
    this.selectedChildId.set(childId);
    this.storage.setActiveChild(childId);
    this.showChildDrawer.set(true);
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
      this.birthDate = '';
      this.babySex = 'male';
      this.showAddChildModal.set(false);
      // No automatic redirect - user stays on landing page to choose action
    }
  }

  openDeleteChild(child: Child, event?: Event) {
    event?.stopPropagation();
    this.childPendingDelete.set(child);
    this.showDeleteChildModal.set(true);
  }

  confirmDeleteChild() {
    const child = this.childPendingDelete();
    if (!child) return;
    this.storage.deleteChild(child.id);
    if (this.selectedChildId() === child.id) {
      this.selectedChildId.set(null);
    }
    this.showDeleteChildModal.set(false);
    this.childPendingDelete.set(null);
  }

  cancelDelete() {
    this.childPendingDelete.set(null);
    this.showDeleteChildModal.set(false);
  }

  closeChildDrawer() {
    this.showChildDrawer.set(false);
    this.selectedChildId.set(null);
  }

  selectChildAndNavigate() {
    const childId = this.selectedChildId();
    if (!childId) return;
    this.storage.setActiveChild(childId);
    this.router.navigate(['/timeline']);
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
    this.router.navigate(['/measurements']);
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
    this.router.navigate(['/diversificare']);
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
    this.router.navigate(['/teething']);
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
    this.router.navigate(['/feeding']);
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
    this.router.navigate(['/development']);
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
}
