import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { BehaviorSubject } from 'rxjs';
import { ModalService } from '../../services/modal.service';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';
import { TermsComponent } from '../terms/terms.component';
import { PrivacyComponent } from '../privacy/privacy.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ModalLayoutComponent, TermsComponent, PrivacyComponent],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  modal = inject(ModalService);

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

  constructor() {
    this.selectedPlan = this.route.snapshot.queryParamMap.get('plan');
  }

  private mapAuthError(e: any): string {
    const message = (e?.message || '').toLowerCase();
    const status = e?.status || e?.code;

    if (message.includes('invalid login') || message.includes('invalid email') || message.includes('invalid credentials') || status === 400 || message.includes('invalid_grant')) {
      return 'Email sau parolă incorecte, sau contul nu a fost confirmat. Verifică emailul pentru link-ul de confirmare.';
    }
    if (message.includes('network') || message.includes('fetch')) {
      return 'Nu te-am putut conecta. Verifică conexiunea la internet și încearcă din nou.';
    }
    return e?.message || 'A apărut o eroare. Te rugăm să încerci din nou.';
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
      this.error = 'Trebuie să accept Termenii și Condițiile pentru a crea un cont.';
      this.showToast(this.error, 'error');
      return;
    }
    
    this.loading$.next(true);
    try {
      if (this.mode === 'login') {
        await this.auth.signIn(this.email, this.password);
        if (!this.auth.user()) {
          this.error = 'Autentificare eșuată. Încearcă din nou.';
          this.showToast(this.error, 'error');
          return;
        }
        const redirectTo = this.route.snapshot.queryParamMap.get('redirectTo') || '/';
        this.router.navigateByUrl(redirectTo, { replaceUrl: true });
        return;
      }

      const result = await this.auth.signUp(this.email, this.password);
      
      // Check if account was actually created or just acknowledged
      if (result.user?.identities?.length === 0) {
        this.error = 'Email-ul este deja înregistrat. Te rugăm să te autentifici.';
        this.showToast(this.error, 'error');
        this.mode = 'login';
        this.password = '';
        return;
      }
      
      this.mode = 'login';
      this.password = '';
      this.error = '';
      this.showToast('Cont creat. Verifică emailul pentru confirmare, apoi autentifică-te.', 'success');
      return;
    } catch (e: any) {
      this.error = this.mapAuthError(e);
      this.showToast(this.error, 'error');
    } finally {
      this.loading$.next(false);
    }
  }

  toggleMode() {
    this.mode = this.mode === 'login' ? 'register' : 'login';
    this.error = '';
  }

  continueAsGuest() {
    // Navigate to home as guest (no authentication required)
    const redirectTo = this.route.snapshot.queryParamMap.get('redirectTo') || '/';
    this.router.navigateByUrl(redirectTo, { replaceUrl: true });
  }

  openTerms() {
    this.modal.openTerms();
  }

  openPrivacy() {
    this.modal.openPrivacy();
  }
}
