import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StorageService } from '../../services/storage.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './landing.html'
})
export class LandingComponent {
  private storage = inject(StorageService);
  private router = inject(Router);

  babyName = signal('');
  birthDate = signal('');

  startJourney() {
    if (this.babyName() && this.birthDate()) {
      this.storage.saveProfile({
        name: this.babyName(),
        birthDate: this.birthDate()
      });
      this.router.navigate(['/timeline']);
    }
  }
}
