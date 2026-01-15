import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { BehaviorSubject } from 'rxjs';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule],
  templateUrl: './forgot-password.html',
  styleUrls: ['./forgot-password.css']
})
export class ForgotPasswordComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private translate = inject(TranslateService);

  email = '';
  error = '';
  success = false;
  loading$ = new BehaviorSubject<boolean>(false);
  toastMessage$ = new BehaviorSubject<string | null>(null);
  toastKind: 'success' | 'error' = 'error';
  toastClosing = false;
  private toastTimeout: any;
  private toastHideTimeout: any;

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

    if (!this.email.trim()) {
      this.error = this.translate.instant('auth.email_required');
      this.showToast(this.error, 'error');
      return;
    }

    this.loading$.next(true);
    try {
      await this.auth.requestPasswordReset(this.email);
      this.success = true;
      this.showToast(this.translate.instant('auth.forgot_password_sent'), 'success', 5000);

      // Redirect to login after 3 seconds
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 3000);
    } catch (e: any) {
      this.error = e?.message || this.translate.instant('auth.forgot_password_error');
      this.showToast(this.error, 'error');
    } finally {
      this.loading$.next(false);
    }
  }

  goBack() {
    this.router.navigate(['/login']);
  }
}
