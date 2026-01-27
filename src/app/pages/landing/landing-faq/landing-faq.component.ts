import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * Landing FAQ Section Component
 * Lazy-loaded frequently asked questions
 */
@Component({
  selector: 'app-landing-faq',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <section class="py-20 bg-white dark:bg-slate-800">
      <div class="container mx-auto px-4 max-w-3xl">
        <h2 class="text-3xl font-bold text-center mb-12">{{ 'landing.faq' | translate }}</h2>
        <!-- FAQ items would be populated -->
      </div>
    </section>
  `
})
export class LandingFaqComponent {
}
