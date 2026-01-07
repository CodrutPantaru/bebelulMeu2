import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { StripeService } from '../../services/stripe.service';
import { StorageService } from '../../services/storage.service';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { APP_VERSION } from '../../version';
import { ModalService } from '../../services/modal.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, PageFooterComponent],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent {
  private auth = inject(AuthService);
  private stripe = inject(StripeService);
  private router = inject(Router);
  private storage = inject(StorageService);
  modal = inject(ModalService);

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

  // Notifications (centralized)
  breastfeedingNotificationInterval = signal(30);
  medicationNotificationMinutesBefore = signal(5);
  medicationNotificationsEnabled = signal(true);

  notificationPermissionGranted = computed(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted';
    }
    return false;
  });

  constructor() {
    // Clear active child when entering settings
    this.storage.setActiveChild(null);

    // Load saved preferences
    const savedBreastfeeding = localStorage.getItem('breastfeedingNotificationInterval');
    if (savedBreastfeeding) {
      this.breastfeedingNotificationInterval.set(parseInt(savedBreastfeeding, 10));
    }

    const savedMinutes = localStorage.getItem('medicationNotificationMinutesBefore');
    if (savedMinutes) {
      this.medicationNotificationMinutesBefore.set(parseInt(savedMinutes, 10));
    }

    const savedEnabled = localStorage.getItem('medicationNotificationsEnabled');
    if (savedEnabled !== null) {
      this.medicationNotificationsEnabled.set(savedEnabled === 'true');
    }
  }

  updateBreastfeedingNotificationInterval(minutes: number) {
    this.breastfeedingNotificationInterval.set(minutes);
    localStorage.setItem('breastfeedingNotificationInterval', minutes.toString());
  }

  setMedicationNotificationBefore(minutes: number) {
    this.medicationNotificationMinutesBefore.set(minutes);
    localStorage.setItem('medicationNotificationMinutesBefore', minutes.toString());
  }

  toggleMedicationNotifications() {
    const newValue = !this.medicationNotificationsEnabled();
    this.medicationNotificationsEnabled.set(newValue);
    localStorage.setItem('medicationNotificationsEnabled', newValue.toString());
  }

  requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  logout(): void {
    this.auth.signOut();
    this.router.navigate(['/login'], { replaceUrl: true });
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
