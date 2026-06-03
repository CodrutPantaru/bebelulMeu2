import { CommonModule } from '@angular/common';
import { Component, inject, Renderer2 } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { BehaviorSubject } from 'rxjs';
import { ModalService } from '../../services/modal.service';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';import { TermsComponent } from '../terms/terms.component';
import { PrivacyComponent } from '../privacy/privacy.component';
import { StorageService } from '../../services/storage.service';
import { AnalyticsService } from '../../services/analytics.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DOCUMENT } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ModalLayoutComponent, TermsComponent, PrivacyComponent, TranslateModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private storage = inject(StorageService);
  private analytics = inject(AnalyticsService);
  modal = inject(ModalService);
  private translate = inject(TranslateService);
  private renderer = inject(Renderer2);
  private document = inject(DOCUMENT);

  email = '';
  password = '';
  agreedToTerms = false;
  mode: 'login' | 'register' = 'login';
  error = '';
  loading$ = new BehaviorSubject<boolean>(false);
  toastMessage$ = new BehaviorSubject<string | null>(null);
  toastKind: 'success' | 'error' = 'error';
  toastClosing = false;
  selectedPlan: string | null = null;
  private toastTimeout: any;
  private toastHideTimeout: any;
  isDarkMode = false;

  constructor() {
    this.selectedPlan = this.route.snapshot.queryParamMap.get('plan');
    if (this.route.snapshot.queryParamMap.get('trial') === '1') {
      this.mode = 'register';
    }
    this.analytics.trackEvent({
      category: 'Conversion Funnel',
      action: 'auth_view',
      metadata: this.getAuthFunnelMetadata(),
    });
    // Load dark mode preference from localStorage
    const savedDarkMode = localStorage.getItem('darkMode');
    this.isDarkMode = savedDarkMode === 'true';
    this.applyDarkMode();
  }

  toggleDarkMode() {
    this.isDarkMode = !this.isDarkMode;
    localStorage.setItem('darkMode', this.isDarkMode.toString());
    this.applyDarkMode();
  }

  private applyDarkMode() {
    const htmlElement = this.document.documentElement;
    if (this.isDarkMode) {
      this.renderer.addClass(htmlElement, 'dark');
      this.renderer.setAttribute(htmlElement, 'data-theme', 'dark');
    } else {
      this.renderer.removeClass(htmlElement, 'dark');
      this.renderer.setAttribute(htmlElement, 'data-theme', 'light');
    }
  }

  private hasGuestData(): boolean {
    // Check for meaningful guest data in localStorage
    const guestKeys = Object.keys(localStorage).filter(key => key.endsWith('__guest'));
    for (const guestKey of guestKeys) {
      const raw = localStorage.getItem(guestKey);
      if (!raw) continue;

      try {
        const parsed = JSON.parse(raw);
        // baby_app_data: ensure at least one child
        if (guestKey.includes('baby_app_data')) {
          const children = Array.isArray(parsed?.children) ? parsed.children : [];
          if (children.length > 0) return true;
          continue;
        }
        // Arrays: must have elements
        if (Array.isArray(parsed) && parsed.length > 0) return true;
        // Objects: non-empty keys
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && Object.keys(parsed).length > 0) return true;
      } catch {
        // Fallback: non-empty string
        if (raw.trim().length > 0) return true;
      }
    }
    return false;
  }

  private async mergeGuestDataWithUser() {
    try {
      // Get all guest keys
      const guestKeys = Object.keys(localStorage).filter(key => key.endsWith('__guest'));
      let userId: string | undefined = this.auth.user()?.id;

      if (!userId) {
        // Try to refresh session to ensure we have the user id
        await this.auth.refreshSession().catch(() => {});
        userId = this.auth.user()?.id;
      }

      if (!userId) return;

      // For each guest key, merge with user data
      for (const guestKey of guestKeys) {
        const baseKey = guestKey.slice(0, -'__guest'.length); // remove the suffix only
        const userKey = `${baseKey}__${userId}`;
        
        const guestData = localStorage.getItem(guestKey);
        const userData = localStorage.getItem(userKey);
        
        if (!guestData) continue;

        try {
          const guestJson = JSON.parse(guestData);

          if (userData) {
            const userJson = JSON.parse(userData);

            // Special case: baby_app_data (children + activeChildId)
            if (baseKey.includes('baby_app_data') && typeof guestJson === 'object' && typeof userJson === 'object') {
              const guestChildren = Array.isArray(guestJson.children) ? guestJson.children : [];
              const userChildren = Array.isArray(userJson.children) ? userJson.children : [];
              const mergedChildren = [...userChildren];
              for (const child of guestChildren) {
                if (child.id && !mergedChildren.some((c: any) => c.id === child.id)) {
                  mergedChildren.push(child);
                }
              }
              const merged = {
                ...guestJson,
                ...userJson,
                children: mergedChildren,
                activeChildId: userJson.activeChildId ?? guestJson.activeChildId ?? null
              };
              localStorage.setItem(userKey, JSON.stringify(merged));
              continue;
            }

            // Both arrays: merge unique by id if present, else by value
            if (Array.isArray(guestJson) && Array.isArray(userJson)) {
              const merged = [...userJson];
              for (const item of guestJson) {
                if (item && typeof item === 'object' && 'id' in item) {
                  if (!merged.some((m: any) => m && m.id === (item as any).id)) {
                    merged.push(item);
                  }
                } else if (!merged.some((m: any) => JSON.stringify(m) === JSON.stringify(item))) {
                  merged.push(item);
                }
              }
              localStorage.setItem(userKey, JSON.stringify(merged));
              continue;
            }

            // Both plain objects: shallow merge, user wins, but keep guest keys
            if (!Array.isArray(guestJson) && !Array.isArray(userJson) && typeof guestJson === 'object' && typeof userJson === 'object') {
              const merged = { ...guestJson, ...userJson };
              localStorage.setItem(userKey, JSON.stringify(merged));
              continue;
            }

            // Different shapes: keep user data
            localStorage.setItem(userKey, userData);
          } else {
            // No user data exists, just copy guest data
            localStorage.setItem(userKey, guestData);
          }
        } catch {
          // Not JSON, just copy as string if user key missing
          if (!userData) {
            localStorage.setItem(userKey, guestData);
          }
        }
      }

      // Delete all guest data
      for (const guestKey of guestKeys) {
        localStorage.removeItem(guestKey);
      }

      // Reload storage to reflect merged data
      this.storage.reloadFromScopedStorage();
    } catch (e) {
      console.error('Error merging guest data:', e);
    }
  }

  private mapAuthError(e: any): string {
    const message = (e?.message || '').toLowerCase();
    const status = e?.status || e?.code;

    if (message.includes('invalid login') || message.includes('invalid email') || message.includes('invalid credentials') || status === 400 || message.includes('invalid_grant')) {
      return this.translate.instant('login.invalidCredentials');
    }
    if (message.includes('network') || message.includes('fetch')) {
      return this.translate.instant('login.networkError');
    }
    return e?.message || this.translate.instant('login.genericError');
  }

  private showToast(message: string, kind: 'success' | 'error' = 'error', durationMs = 5000) {
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    if (this.toastHideTimeout) clearTimeout(this.toastHideTimeout);
    this.toastMessage$.next(message);
    this.toastKind = kind;
    this.toastClosing = false;
    this.toastTimeout = setTimeout(() => this.startToastClose(), durationMs);
  }

  closeToastNow() {
    if (!this.toastMessage$.value) return;
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    if (this.toastHideTimeout) clearTimeout(this.toastHideTimeout);
    this.startToastClose();
  }

  private startToastClose() {
    if (this.toastClosing) return;
    this.toastClosing = true;
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    if (this.toastHideTimeout) clearTimeout(this.toastHideTimeout);
    this.toastHideTimeout = setTimeout(() => this.finishToastClose(), 400);
  }

  onToastAnimationEnd() {
    if (this.toastClosing) this.finishToastClose();
  }

  private finishToastClose() {
    if (this.toastHideTimeout) clearTimeout(this.toastHideTimeout);
    this.toastHideTimeout = null;
    this.toastMessage$.next(null);
    this.toastClosing = false;
  }

  async submit() {
    this.error = '';
    
    // Check T&C for register mode
    if (this.mode === 'register' && !this.agreedToTerms) {
      this.error = this.translate.instant('login.mustAcceptTerms');
      this.showToast(this.error, 'error');
      return;
    }
    
    this.loading$.next(true);
    this.analytics.trackEvent({
      category: 'Conversion Funnel',
      action: `${this.mode}_attempt`,
      metadata: this.getAuthFunnelMetadata(),
    });
    try {
      if (this.mode === 'login') {
        await this.auth.signIn(this.email, this.password);
        if (!this.auth.user()) {
          this.error = this.translate.instant('login.authFailed');
          this.analytics.trackError('login_failed', {
            ...this.getAuthFunnelMetadata(),
            error: this.error,
          });
          this.showToast(this.error, 'error');
          return;
        }

        this.analytics.trackConversion('login_success', undefined, this.getAuthFunnelMetadata());

        // Check for guest data and offer to merge (App modal layout)
        if (this.hasGuestData()) {
          const confirmed = await this.modal.openConfirm(
            this.translate.instant('login.guestDataDetected'),
            this.translate.instant('login.guestDataMessage', { email: this.auth.user()?.email || this.translate.instant('login.authenticated') }),
            this.translate.instant('login.mergeGuest'),
            this.translate.instant('login.deleteGuest')
          );

          if (confirmed) {
            await this.mergeGuestDataWithUser();
            this.storage.reloadFromScopedStorage();
            this.showToast(this.translate.instant('login.guestDataMerged'), 'success', 3000);
            // Reload app so all scoped services re-read user data
            setTimeout(() => window.location.reload(), 200);
          } else {
            // Delete guest data
            const guestKeys = Object.keys(localStorage).filter(key => key.endsWith('__guest'));
            for (const key of guestKeys) {
              localStorage.removeItem(key);
            }
            this.showToast(this.translate.instant('login.guestDataDeleted'), 'success', 2000);
          }
        }

        const redirectTo = this.route.snapshot.queryParamMap.get('redirectTo') || '/';
        this.router.navigateByUrl(redirectTo, { replaceUrl: true });
        return;
      }

      const result = await this.auth.signUp(this.email, this.password);
      
      // Check if account was actually created or just acknowledged
      if (result.user?.identities?.length === 0) {
        this.error = this.translate.instant('login.emailAlreadyRegistered');
        this.showToast(this.error, 'error');
        this.mode = 'login';
        this.password = '';
        return;
      }
      
      const signupMetadata = this.getAuthFunnelMetadata({ authMode: 'register' });
      this.mode = 'login';
      this.password = '';
      this.error = '';
      this.analytics.trackConversion('sign_up', undefined, signupMetadata);
      this.showToast(this.translate.instant('login.accountCreated'), 'success');
      return;
    } catch (e: any) {
      this.error = this.mapAuthError(e);
      this.analytics.trackError(`${this.mode}_failed`, {
        ...this.getAuthFunnelMetadata(),
        error: this.error,
      });
      this.showToast(this.error, 'error');
    } finally {
      this.loading$.next(false);
    }
  }

  toggleMode() {
    this.analytics.trackEvent({
      category: 'Conversion Funnel',
      action: this.mode === 'login' ? 'switch_to_register' : 'switch_to_login',
      metadata: this.getAuthFunnelMetadata(),
    });
    this.mode = this.mode === 'login' ? 'register' : 'login';
    this.error = '';
  }

  continueAsGuest() {
    this.analytics.trackEvent({
      category: 'Conversion Funnel',
      action: 'continue_as_guest',
      metadata: this.getAuthFunnelMetadata(),
    });
    // Navigate to home as guest (no authentication required)
    this.router.navigateByUrl('/', { replaceUrl: true });
  }

  openTerms() {
    this.modal.openTerms();
  }

  openPrivacy() {
    this.modal.openPrivacy();
  }

  private getAuthFunnelMetadata(extra: Record<string, any> = {}): Record<string, any> {
    const query = this.route.snapshot.queryParamMap;

    return {
      authMode: this.mode,
      selectedPlan: query.get('plan') || undefined,
      requestedTrial: query.get('trial') || undefined,
      redirectTo: query.get('redirectTo') || undefined,
      source: query.get('source') || undefined,
      ...extra,
    };
  }
}
