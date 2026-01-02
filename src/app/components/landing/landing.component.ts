import { CommonModule } from "@angular/common";
import { Component, inject, signal, computed, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterModule } from "@angular/router";
import { StorageService } from "../../services/storage.service";
import { DiversificareService } from "../../services/diversificare.service";
import { Header } from "../header/header";

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header],
  templateUrl: './landing.html'
})
export class LandingComponent implements OnInit {
  private storage = inject(StorageService);
  private diversificareService = inject(DiversificareService);
  private router = inject(Router);

  babyName = '';
  birthDate = '';
  babySex: 'male' | 'female' = 'male';
  showAddChildModal = signal(false);

  ngOnInit() {
    // No automatic redirect - let user choose from dashboard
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

  selectChildAndNavigate(childId: string) {
    this.storage.setActiveChild(childId);
    this.router.navigate(['/timeline']);
  }

  navigateToMeasurements(childId: string) {
    this.storage.setActiveChild(childId);
    this.router.navigate(['/measurements']);
  }

  navigateToDiversificare(childId: string) {
    this.storage.setActiveChild(childId);
    this.router.navigate(['/diversificare']);
  }

  navigateToTeething(childId: string) {
    this.storage.setActiveChild(childId);
    this.router.navigate(['/teething']);
  }
}
