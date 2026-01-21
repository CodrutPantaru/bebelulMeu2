import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../services/auth.service';
import { StripeService } from '../../services/stripe.service';
import { StorageService } from '../../services/storage.service';
import { AppInfoService } from '../../services/app-info.service';
import { MeasurementUnitsService } from '../../services/measurement-units.service';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { APP_VERSION } from '../../version';
import { ModalService } from '../../services/modal.service';
import { AffiliateService } from '../../services/affiliate.service';
import { PlatformConfigService } from '../../services/platform-config.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, Header, PageFooterComponent],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent {
  private auth = inject(AuthService);
  private stripe = inject(StripeService);
  private router = inject(Router);
  private storage = inject(StorageService);
  appInfo = inject(AppInfoService);
  modal = inject(ModalService);
  private translate = inject(TranslateService);
  private document = inject(DOCUMENT);
  private affiliate = inject(AffiliateService);
  private platformConfig = inject(PlatformConfigService);
  private unitsService = inject(MeasurementUnitsService);

  isAdSupported = this.platformConfig.hasAds;

  affiliateOptions = this.affiliate.getAffiliateOptions();
  selectedAffiliateLocale = signal(this.affiliate.getAffiliateLocale());

  // Unit Preferences
  unitPreferences = signal(this.unitsService.getPreferences());
  weightUnit = signal<'g' | 'lb'>(this.unitsService.getUnit('weight') as 'g' | 'lb');
  heightUnit = signal<'cm' | 'in'>(this.unitsService.getUnit('height') as 'cm' | 'in');
  headCircumferenceUnit = signal<'cm' | 'in'>(this.unitsService.getUnit('headCircumference') as 'cm' | 'in');

  user = this.auth.user;
  hasProAccess = this.auth.hasProAccess;
  hasPaidPlan = this.auth.isPro; // Only paid plans, not trial
  accessLabel = this.auth.accessLabel;
  isTrialActive = this.auth.isTrialActive;
  trialDaysLeft = this.auth.trialDaysLeft;

  showDeleteConfirm = signal(false);
  isDeleting = signal(false);
  deleteError = signal<string | null>(null);
  appVersion = APP_VERSION;

  constructor() {
    // Clear active child when entering settings
    this.storage.setActiveChild(null);
  }

  get isDarkMode(): boolean {
    return (this.document as Document).documentElement.classList.contains('dark');
  }

  logout(): void {
    this.auth.signOut();
    // Use setTimeout to ensure signOut is complete before navigation
    setTimeout(() => {
      this.router.navigate(['/login'], { replaceUrl: true });
    }, 300);
  }

  goBack(): void {
    this.router.navigate(['/'], { replaceUrl: true });
  }

  goToChangelog(): void {
    this.router.navigate(['/changelog']);
  }

  onAffiliateLocaleChange(locale: string) {
    this.selectedAffiliateLocale.set(locale);
    this.affiliate.setAffiliateLocale(locale);
  }

  openDeleteConfirm(): void {
    this.showDeleteConfirm.set(true);
    this.deleteError.set(null);
  }

  cancelDelete(): void {
    this.showDeleteConfirm.set(false);
    this.deleteError.set(null);
  }

  async confirmDelete(): Promise<void> {
    this.isDeleting.set(true);
    this.deleteError.set(null);

    try {
      await this.auth.deleteAccount();

      try {
        localStorage.clear();
      } catch (_e) {}

      this.showDeleteConfirm.set(false);
      this.isDeleting.set(false);

      // Redirect to login
      this.router.navigate(['/login'], { replaceUrl: true });
    } catch (err: any) {
      this.deleteError.set(
        err.message || this.translate.instant('settings.deleteAccountError')
      );
      this.isDeleting.set(false);
    }
  }

  async openPortal(): Promise<void> {
    try {
      await this.stripe.openCustomerPortal();
    } catch (err: any) {
      this.modal.openError(this.translate.instant('modals.errors.paymentError'), err?.message || this.translate.instant('modals.errors.portalError'));
    }
  }

  setWeightUnit(unit: 'g' | 'lb'): void {
    this.unitsService.setUnit('weight', unit);
    this.weightUnit.set(unit);
  }

  setHeightUnit(unit: 'cm' | 'in'): void {
    this.unitsService.setUnit('height', unit);
    this.heightUnit.set(unit);
  }

  setHeadCircumferenceUnit(unit: 'cm' | 'in'): void {
    this.unitsService.setUnit('headCircumference', unit);
    this.headCircumferenceUnit.set(unit);
  }

  resetUnitsToDefaults(): void {
    this.unitsService.resetToDefaults();
    this.weightUnit.set('g');
    this.heightUnit.set('cm');
    this.headCircumferenceUnit.set('cm');
  }
}
