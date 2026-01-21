import { Component, inject, OnInit, OnDestroy, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ModalService } from '../../services/modal.service';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';import { PlatformConfigService } from '../../services/platform-config.service';
import { AffiliateService } from '../../services/affiliate.service';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-free-trial-welcome',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, TranslateModule, ModalLayoutComponent],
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

        <!-- Setup Section: Language Selection -->
        <div *ngIf="isAdSupported" class="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
          <div class="space-y-2">
            <p class="text-sm font-semibold text-slate-900">{{ 'adWelcome.languageTitle' | translate }}</p>
            <p class="text-xs text-slate-600 leading-relaxed">
              {{ 'adWelcome.languageDescription' | translate }}
            </p>
          </div>
          <select [formControl]="languageControl"
                  class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 hover:border-slate-300">
            <option *ngFor="let lang of availableLanguages" [value]="lang">
              {{ ('common.languageNames.' + lang) | translate }}
            </option>
          </select>
        </div>

        <!-- Setup Section: Marketplace Selection -->
        <div *ngIf="isAdSupported" class="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
          <div class="space-y-2">
            <p class="text-sm font-semibold text-slate-900">{{ (welcomePrefix + '.marketplaceTitle') | translate }}</p>
            <p class="text-xs text-slate-600 leading-relaxed">
              {{ (welcomePrefix + '.marketplaceDescription') | translate }}
            </p>
          </div>
          <select [formControl]="localeControl"
                  class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 hover:border-slate-300">
            <option *ngFor="let opt of affiliateOptions" [value]="opt.value">
              {{ opt.label }}
            </option>
          </select>
          <p class="text-xs text-slate-500 italic">{{ (welcomePrefix + '.marketplaceChangeHint') | translate }}</p>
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
  private affiliateService = inject(AffiliateService);
  i18nService = inject(I18nService);
  private destroy$ = new Subject<void>();

  isAdSupported = this.platformConfig.hasAds;
  welcomePrefix = this.isAdSupported ? 'adWelcome' : 'freeTrial';
  welcomeIcon = this.isAdSupported ? '🎁' : '💝';
  affiliateOptions = this.affiliateService.getAffiliateOptions();
  
  availableLanguages = this.i18nService.availableLanguages;

  // Reactive form controls
  languageControl = new FormControl(this.i18nService.getLanguage());
  localeControl = new FormControl(this.affiliateService.getAffiliateLocale());

  constructor() {
    // Listen to language changes and auto-match marketplace ONLY in welcome modal
    effect(() => {
      const currentLang = this.i18nService.currentLanguage();
      const isModalOpen = this.modal.modalState().freeTrialWelcome;
      
      if (this.languageControl.value !== currentLang) {
        this.languageControl.setValue(currentLang, { emitEvent: false });
      }
      
      // Auto-match marketplace to language ONLY when modal is open
      if (this.isAdSupported && isModalOpen) {
        const matchedLocale = this.getMatchingLocale(currentLang);
        if (matchedLocale && this.localeControl.value !== matchedLocale) {
          this.localeControl.setValue(matchedLocale, { emitEvent: false });
        }
      }
    });

    // Update language when control changes
    this.languageControl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(lang => {
      if (lang) {
        this.i18nService.setLanguage(lang);
      }
    });
  }

  private getMatchingLocale(language: string): string | null {
    // Map language codes to Amazon/eMAG locales
    const languageToLocale: Record<string, string> = {
      'ro': 'emag-ro',      // Romanian → eMAG Romania
      'en': 'en-US',        // English → Amazon US
      'it': 'it-IT',        // Italian → Amazon IT
      'fr': 'fr-FR',        // French → Amazon FR
      'es': 'es-ES',        // Spanish → Amazon ES
      'de': 'de-DE',        // German → Amazon DE
      'nl': 'en-GB',        // Dutch → Amazon UK (no NL Amazon)
      'pl': 'de-DE',        // Polish → Amazon DE (no PL Amazon)
      'pt': 'es-ES'         // Portuguese → Amazon ES (close proximity)
    };
    
    return languageToLocale[language] || 'en-US';
  }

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
    if (this.isAdSupported && this.localeControl.value) {
      this.affiliateService.setAffiliateLocale(this.localeControl.value);
    }
    const storageKey = this.isAdSupported ? 'hasSeenAdWelcome' : 'hasSeenFreeTrialWelcome';
    localStorage.setItem(storageKey, 'true');
    this.modal.closeFreeTrialWelcome();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
