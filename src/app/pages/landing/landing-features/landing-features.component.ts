import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * Landing Features Section Component
 * Displays core features grid
 */
@Component({
  selector: 'app-landing-features',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <section class="py-20 bg-slate-900">
      <div class="container mx-auto px-4">
        <h2 class="text-3xl font-bold text-center text-white mb-12">{{ 'landing.features' | translate }}</h2>
        <!-- Features grid would be populated from landing component -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <!-- Feature cards here -->
        </div>
      </div>
    </section>
  `
})
export class LandingFeaturesComponent {
}
