import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ModalService } from '../../services/modal.service';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';
import { PlatformConfigService } from '../../services/platform-config.service';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-free-trial-welcome',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, ModalLayoutComponent],
  template: `
    <app-modal-layout
      *ngIf="modal.modalState().freeTrialWelcome"
      [title]="(welcomePrefix + '.title') | translate"
      [icon]="welcomeIcon"
      [theme]="isAdSupported ? 'emerald' : 'blue'"
      [closeLabel]="'common.close' | translate"
      [saveLabel]="(welcomePrefix + '.thanks') | translate"
      [showFooter]="true"
      [maxWidth]="'max-w-md'"
      (close)="closeFreeTrialWelcome()"
      (save)="closeFreeTrialWelcome()">
      <div content class="space-y-4">
        <div class="rounded-2xl bg-slate-50 border border-slate-200 p-4">
          <p class="text-sm leading-relaxed text-slate-800" [innerHTML]="(welcomePrefix + '.welcome') | translate"></p>
        </div>

        <div class="space-y-3 rounded-xl bg-white border border-slate-200 p-4 mb-1 text-slate-900">
          <div class="flex items-start gap-3">
            <div class="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0 text-lg font-bold">✓</div>
            <div class="flex-1">
              <p class="text-sm font-semibold text-slate-900">{{ (welcomePrefix + '.feature1.title') | translate }}</p>
              <p class="text-xs text-slate-700 mt-0.5">{{ (welcomePrefix + '.feature1.description') | translate }}</p>
            </div>
          </div>
          
          <div *ngIf="!isAdSupported" class="flex items-start gap-3">
            <div class="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0 text-lg font-bold">✓</div>
            <div class="flex-1">
              <p class="text-sm font-semibold text-slate-900">{{ (welcomePrefix + '.feature2.title') | translate }}</p>
              <p class="text-xs text-slate-700 mt-0.5">{{ (welcomePrefix + '.feature2.description') | translate }}</p>
            </div>
          </div>

          <div class="flex items-start gap-3" *ngIf="!isAdSupported">
            <div class="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0 text-lg font-bold">✓</div>
            <div class="flex-1">
              <p class="text-sm font-semibold text-slate-900">{{ (welcomePrefix + '.feature3.title') | translate }}</p>
              <p class="text-xs text-slate-700 mt-0.5">{{ (welcomePrefix + '.feature3.description') | translate }}</p>
            </div>
          </div>
        </div>



        <div class="rounded-xl bg-slate-50 border border-slate-200 p-3">
          <p class="text-xs text-slate-700 leading-relaxed">
            {{ (welcomePrefix + '.footer') | translate }}
          </p>
        </div>
      </div>
    </app-modal-layout>
  `
})
export class FreeTrialWelcomeComponent implements OnInit, OnDestroy {
  modal = inject(ModalService);
  private platformConfig = inject(PlatformConfigService);
  i18nService = inject(I18nService);

  isAdSupported = this.platformConfig.hasAds;
  welcomePrefix = this.isAdSupported ? 'adWelcome' : 'freeTrial';
  welcomeIcon = this.isAdSupported ? '🎁' : '💝';

  ngOnInit() {
    const storageKey = this.isAdSupported ? 'hasSeenAdWelcome' : 'hasSeenFreeTrialWelcome';
    const hasSeenWelcome = localStorage.getItem(storageKey);
    if (!hasSeenWelcome) {
      // Delay modal opening to allow ads to load first (important for AdSense verification)
      setTimeout(() => {
        this.modal.openFreeTrialWelcome();
      }, 10000); // 10 second delay to ensure ads are fully loaded and visible
    }
  }

  closeFreeTrialWelcome() {
    const storageKey = this.isAdSupported ? 'hasSeenAdWelcome' : 'hasSeenFreeTrialWelcome';
    localStorage.setItem(storageKey, 'true');
    this.modal.closeFreeTrialWelcome();
  }

  ngOnDestroy() {
  }
}
