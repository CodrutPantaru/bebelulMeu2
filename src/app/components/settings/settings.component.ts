import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { GoogleDriveService } from '../../services/google-drive.service';
import { StripeService } from '../../services/stripe.service';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { APP_VERSION } from '../../version';
import { ModalService } from '../../services/modal.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, RouterModule, Header, PageFooterComponent],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent {
  private auth = inject(AuthService);
  private googleDrive = inject(GoogleDriveService);
  private stripe = inject(StripeService);
  private router = inject(Router);
  modal = inject(ModalService);

  user = this.auth.user;
  syncMode = this.googleDrive.syncMode;
  isLoggedIn = this.googleDrive.isLoggedIn;
  reauthNeeded = this.googleDrive.reauthNeeded;
  hasProAccess = this.auth.hasProAccess;
  hasPaidPlan = this.auth.isPro; // Only paid plans, not trial
  accessLabel = this.auth.accessLabel;
  isTrialActive = this.auth.isTrialActive;
  trialDaysLeft = this.auth.trialDaysLeft;

  showDeleteConfirm = signal(false);
  isDeleting = signal(false);
  deleteError = signal<string | null>(null);
  appVersion = APP_VERSION;

  logout(): void {
    // Șterge starea de sincronizare salvată
    localStorage.removeItem('sync_prompt_dismissed_v1');
    this.auth.signOut();
    this.router.navigate(['/login'], { replaceUrl: true });
  }

  signOutGoogle(): void {
    this.googleDrive.signOut();
  }

  loginGoogle(): void {
    this.googleDrive.login();
  }

  goBack(): void {
    this.router.navigate(['/'], { replaceUrl: true });
  }

  goToChangelog(): void {
    this.router.navigate(['/changelog']);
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
        this.googleDrive.signOut();
      } catch (_e) {}

      try {
        localStorage.clear();
      } catch (_e) {}

      this.showDeleteConfirm.set(false);
      this.isDeleting.set(false);

      // Redirect to login
      this.router.navigate(['/login'], { replaceUrl: true });
    } catch (err: any) {
      this.deleteError.set(
        err.message || 'A apărut o eroare la ștergerea contului. Încearcă din nou.'
      );
      this.isDeleting.set(false);
    }
  }

  async openPortal(): Promise<void> {
    try {
      await this.stripe.openCustomerPortal();
    } catch (err: any) {
      this.modal.openError('Eroare plată', err?.message || 'Nu am putut deschide portalul de gestionare.');
    }
  }
}
