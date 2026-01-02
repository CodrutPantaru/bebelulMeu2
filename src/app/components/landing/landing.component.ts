import { CommonModule } from "@angular/common";
import { Component, inject, signal, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterModule } from "@angular/router";
import { StorageService } from "../../services/storage.service";

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './landing.html'
})
export class LandingComponent implements OnInit {
  private storage = inject(StorageService);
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
}
