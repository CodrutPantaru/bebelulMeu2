import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * Landing Tools Section Component
 * Quick access to main tools
 */
@Component({
  selector: 'app-landing-tools',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <section class="py-20 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-slate-800 dark:to-slate-700">
      <div class="container mx-auto px-4">
        <h2 class="text-3xl font-bold text-center mb-12">{{ 'landing.tools' | translate }}</h2>
        <!-- Tool buttons grid -->
      </div>
    </section>
  `
})
export class LandingToolsComponent {
}
