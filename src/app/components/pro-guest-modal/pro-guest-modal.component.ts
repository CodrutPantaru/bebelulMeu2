import { Component, inject } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ModalService } from '../../services/modal.service';
import { AuthService } from '../../services/auth.service';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-pro-guest-modal',
  standalone: true,
  imports: [CommonModule, TranslateModule, ModalLayoutComponent],
  template: `
    @if (modalService.modalState().proGuestModal) {
      <app-modal-layout 
        [title]="'proGuestModal.title' | translate"
        [icon]="'⭐'"
        [showFooter]="false"
        (close)="close()">
        <div content class="w-full max-w-md mx-auto">
          <!-- Header -->
          <div class="text-center mb-6">
            <h2 class="text-2xl font-black mb-2" [ngClass]="isDarkMode ? 'text-slate-100' : 'text-slate-900'">
              {{ 'proGuestModal.withTrialTitle' | translate }}
            </h2>
            <p [ngClass]="isDarkMode ? 'text-slate-400' : 'text-slate-600'" class="text-sm">
              {{ 'proGuestModal.description' | translate }}
            </p>
          </div>

          <!-- Trial Status Info -->
          <div *ngIf="trialDaysLeft !== null" class="mb-6 p-4 rounded-xl" [ngClass]="isDarkMode ? 'bg-blue-950 border border-blue-700' : 'bg-blue-50 border border-blue-200'">
            <p class="text-center font-semibold" [ngClass]="isDarkMode ? 'text-blue-300' : 'text-blue-700'">
              <span *ngIf="!hasUsedTrial">
                {{ 'proGuestModal.haveTrialLeft' | translate: { days: trialDaysLeft } }}
              </span>
              <span *ngIf="hasUsedTrial">
                {{ 'proGuestModal.alreadyUsedTrial' | translate }}
              </span>
            </p>
          </div>

          <!-- What You Get -->
          <div class="mb-6">
            <h3 [ngClass]="isDarkMode ? 'text-slate-200' : 'text-slate-800'" class="font-bold text-sm mb-3">
              {{ 'proGuestModal.whatYouGet' | translate }}
            </h3>
            <ul [ngClass]="isDarkMode ? 'text-slate-300' : 'text-slate-700'" class="space-y-2 text-sm">
              <li>{{ 'proGuestModal.feature1' | translate }}</li>
              <li>{{ 'proGuestModal.feature2' | translate }}</li>
              <li>{{ 'proGuestModal.feature3' | translate }}</li>
              <li>{{ 'proGuestModal.feature4' | translate }}</li>
            </ul>
          </div>

          <!-- Note about authentication -->
          <p *ngIf="!hasUsedTrial && trialDaysLeft === null"
             [ngClass]="isDarkMode ? 'text-slate-400 bg-slate-800' : 'text-slate-600 bg-slate-100'"
             class="text-xs mb-6 p-3 rounded-lg">
            💡 {{ 'proGuestModal.note' | translate }}
          </p>

          <!-- Action Buttons -->
          <div class="space-y-3">
            <!-- Start Trial Button (only if hasn't used it) -->
            <button 
              *ngIf="isLoggedIn && !hasUsedTrial && trialDaysLeft === null && !auth.hasProAccess()"
              (click)="startTrial()"
              [disabled]="isLoading"
              class="w-full py-3 px-4 rounded-lg font-bold text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all">
              <span *ngIf="!isLoading">{{ 'proGuestModal.actions.startFreeTrial' | translate }}</span>
              <span *ngIf="isLoading">{{ 'common.loading' | translate }}</span>
            </button>

            <!-- Continue as Guest Button (only for guests without active trial) -->
            <button 
              *ngIf="!hasUsedTrial && trialDaysLeft === null"
              (click)="upgradeAsGuest()"
              class="w-full py-3 px-4 rounded-lg font-bold text-white bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 transition-all">
              {{ 'proGuestModal.actions.upgradeAsGuest' | translate }}
            </button>

            <!-- Buy PRO Button (for those who already used trial or have trial) -->
            <button 
              *ngIf="hasUsedTrial || trialDaysLeft !== null"
              (click)="upgradeToPro()"
              class="w-full py-3 px-4 rounded-lg font-bold text-white bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 transition-all">
              {{ 'proGuestModal.actions.upgradeToPro' | translate }}
            </button>

            <!-- Login Button (for those who already have account) -->
            <button 
              (click)="goToLogin()"
              class="w-full py-3 px-4 rounded-lg font-bold transition-all"
              [ngClass]="isDarkMode 
                ? 'bg-slate-700 hover:bg-slate-600 text-white' 
                : 'bg-slate-200 hover:bg-slate-300 text-slate-900'">
              {{ 'proGuestModal.actions.login' | translate }}
            </button>

            <!-- Close Button -->
            <button 
              (click)="close()"
              class="w-full py-2 px-4 rounded-lg font-semibold transition-all"
              [ngClass]="isDarkMode 
                ? 'text-slate-300 hover:text-slate-100' 
                : 'text-slate-600 hover:text-slate-900'">
              {{ 'proGuestModal.actions.close' | translate }}
            </button>
          </div>
        </div>
      </app-modal-layout>
    }
  `,
  styles: [`
    :host {
      display: contents;
    }
  `]
})
export class ProGuestModalComponent {
  modalService = inject(ModalService);
  auth = inject(AuthService);
  private router = inject(Router);
  private translate = inject(TranslateService);
  private document = inject(DOCUMENT);

  isLoading = false;
  
  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  get trialDaysLeft(): number | null {
    return this.modalService.proGuestTrialDaysLeft();
  }

  get hasUsedTrial(): boolean {
    return this.modalService.proGuestHasUsedTrial();
  }

  get isLoggedIn(): boolean {
    return !!this.auth.user();
  }

  close() {
    this.modalService.closeProGuestModal();
  }

  async startTrial() {
    try {
      this.isLoading = true;
      await this.auth.startTrial(10);
      this.close();
      // Optionally show a success message or toast
    } catch (error) {
      console.error('Failed to start trial:', error);
      // Handle error - show toast or error message
    } finally {
      this.isLoading = false;
    }
  }

  upgradeAsGuest() {
    // For guests, simply dismiss the modal; no navigation
    this.close();
  }

  upgradeToPro() {
    // User who already used trial or wants to upgrade
    this.close();
    this.router.navigate(['/upgrade']);
  }

  goToLogin() {
    // Already have account - go to login
    this.close();
    this.router.navigate(['/login']);
  }
}

