import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TranslatePipe, TranslateModule } from '@ngx-translate/core';

/**
 * Landing Hero Section Component
 * Extracts the hero section from landing page for better code splitting
 */
@Component({
  selector: 'app-landing-hero',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslatePipe, TranslateModule],
  template: `
    <section class="relative min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-slate-900 dark:to-slate-800 overflow-hidden">
      <!-- Hero content would go here - simplified for now -->
      <div class="container mx-auto px-4 py-16 text-center">
        <h1 class="text-4xl font-bold mb-4">{{ 'landing.title' | translate }}</h1>
        <p class="text-lg text-gray-600 dark:text-gray-300">{{ 'landing.subtitle' | translate }}</p>
      </div>
    </section>
  `
})
export class LandingHeroComponent {
}
