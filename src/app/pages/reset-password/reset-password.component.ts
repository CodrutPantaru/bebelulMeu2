import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { BehaviorSubject } from 'rxjs';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule],
  templateUrl: './reset-password.html',
  styleUrls: ['./reset-password.css']
})
export class ResetPasswordComponent implements OnInit, OnDestroy {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private translate = inject(TranslateService);

  newPassword = '';
  confirmPassword = '';
  error = '';
  success = false;
  loading$ = new BehaviorSubject<boolean>(false);
  toastMessage$ = new BehaviorSubject<string | null>(null);
  toastKind: 'success' | 'error' = 'error';
  toastClosing = false;
  passwordMismatch = false;
  
  // Real-time validation
  passwordChecks = {
    minLength: false,
    hasUppercase: false,
    hasLowercase: false,
    hasDigit: false
  };
  allChecksPassed = false;
  
  private toastTimeout: any;
  private toastHideTimeout: any;

  ngOnInit() {
    // Check if user arrived via redirect from email
    // Supabase automatically sets the session when user clicks link
    const hash = window.location.hash;
    if (hash.includes('access_token')) {
      // Token is in URL, Supabase client will handle it
    }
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

  private validatePasswordStrength(password: string): string | null {
    if (password.length < 12) {
      return this.translate.instant('auth.passwordMinLength');
    }
    if (!/[a-z]/.test(password)) {
      return this.translate.instant('auth.passwordMustHaveLowercase');
    }
    if (!/[A-Z]/.test(password)) {
      return this.translate.instant('auth.passwordMustHaveUppercase');
    }
    if (!/[0-9]/.test(password)) {
      return this.translate.instant('auth.passwordMustHaveDigit');
    }
    return null;
  }

  onPasswordChange() {
    // Update real-time validation checks
    this.passwordChecks.minLength = this.newPassword.length >= 12;
    this.passwordChecks.hasUppercase = /[A-Z]/.test(this.newPassword);
    this.passwordChecks.hasLowercase = /[a-z]/.test(this.newPassword);
    this.passwordChecks.hasDigit = /[0-9]/.test(this.newPassword);
    
    this.allChecksPassed = Object.values(this.passwordChecks).every(check => check);
    
    // Also update mismatch on every change
    this.passwordMismatch = this.newPassword !== this.confirmPassword && this.confirmPassword.length > 0;
  }

  async submit() {
    this.error = '';

    if (!this.newPassword.trim()) {
      this.error = this.translate.instant('auth.enterNewPassword');
      this.showToast(this.error, 'error');
      return;
    }

    const strengthError = this.validatePasswordStrength(this.newPassword);
    if (strengthError) {
      this.error = strengthError;
      this.showToast(this.error, 'error');
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      this.error = this.translate.instant('auth.password_mismatch');
      this.showToast(this.error, 'error');
      return;
    }

    this.loading$.next(true);
    try {
      await this.auth.updatePassword(this.newPassword);
      this.success = true;
      this.showToast(this.translate.instant('auth.passwordResetSuccess'), 'success', 5000);

      // Redirect to login after 3 seconds
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 3000);
    } catch (e: any) {
      const message = (e?.message || '').toLowerCase();
      if (message.includes('session')) {
        this.error = this.translate.instant('auth.resetLinkExpired');
      } else {
        this.error = e?.message || this.translate.instant('auth.resetPasswordError');
      }
      this.showToast(this.error, 'error');
    } finally {
      this.loading$.next(false);
    }
  }

  goBack() {
    this.router.navigate(['/login']);
  }

  ngOnDestroy() {
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }
    if (this.toastHideTimeout) {
      clearTimeout(this.toastHideTimeout);
    }
  }
}
