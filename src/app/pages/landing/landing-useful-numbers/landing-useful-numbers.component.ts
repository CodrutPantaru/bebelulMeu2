import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { UsefulNumbersService } from '../../../services/useful-numbers.service';

/**
 * Landing Useful Numbers Section Component
 * Displays emergency numbers and useful contacts
 */
@Component({
  selector: 'app-landing-useful-numbers',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <section class="py-20 bg-slate-50 dark:bg-slate-900">
      <div class="container mx-auto px-4">
        <h2 class="text-3xl font-bold text-center mb-12">{{ 'landing.usefulNumbers' | translate }}</h2>
        <!-- Useful numbers display -->
      </div>
    </section>
  `
})
export class LandingUsefulNumbersComponent {
  private usefulNumbersService = inject(UsefulNumbersService);
  usefulNumbers = signal<any[]>([]);

  ngOnInit() {
    // Load useful numbers
  }
}
