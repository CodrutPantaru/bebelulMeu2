import { CommonModule } from '@angular/common';
import { Component, inject, effect, Input, signal, HostListener, ElementRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { GoogleDriveService } from '../../services/google-drive.service';
import { StorageService } from '../../services/storage.service';
import { PwaService } from '../../services/pwa.service';
import { MeasurementService } from '../../services/measurement.service';
import { AuthService } from '../../services/auth.service';
import { StripeService } from '../../services/stripe.service';
import { ToastService } from '../../services/toast.service';
import { ModalService } from '../../services/modal.service';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ModalLayoutComponent],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  @Input() title: string = 'Bebelul Meu';
  @Input() subtitle: string = 'Monitorizare dezvoltare bebe';
  @Input() icon: string = '👶';
  @Input() logoSrc: string = 'assets/icons/appIcon-192.png';
  @Input() showBack: boolean = false;
  @Input() backRoute: string = '/';
  @Input() bgGradient: string = 'from-blue-50 to-slate-50';
  @Input() breastfeedingDuration: string = '';
  @Input() isBreastfeedingActive: boolean = false;

  storage = inject(StorageService);
  googleDrive = inject(GoogleDriveService);
  measurementService = inject(MeasurementService);
  pwa = inject(PwaService);
  auth = inject(AuthService);
  private router = inject(Router);
  private stripe = inject(StripeService);
  private toast = inject(ToastService);
  private elementRef = inject(ElementRef);
  modal = inject(ModalService);
  menuOpen = signal(false);
  showNotificationBanner = signal(false);
  showIOSInstallBanner = signal(false);
  notificationPermission = signal<NotificationPermission>('default');
  isIOS = signal(false);
  isPWA = signal(false);

  feedback = { message: '', type: '', visible: false };

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.menuOpen()) {
      const clickedInside = this.elementRef.nativeElement.contains(event.target);
      if (!clickedInside) {
        this.closeMenu();
      }
    }
  }

  constructor() {
    // Monitor login status and fetch children after login
    effect(() => {
      if (this.googleDrive.isLoggedIn()) {
        this.loadChildrenFromDrive();
      }
    });
    
    // Detect iOS and PWA mode
    this.detectIOSAndPWA();
    
    // Check notification permission at startup
    this.checkNotificationStatus();
  }

  async logout() {
    try {
      await this.auth.signOut();
      this.router.navigate(['/login']);
    } catch (err) {
      console.error('Logout failed', err);
    } finally {
      this.closeMenu();
    }
  }

  async openPortal() {
    this.closeMenu();
    try {
      await this.stripe.openCustomerPortal();
    } catch (err) {
      console.error('Portal failed', err);
      this.modal.openError('Eroare plată', 'Eroare la deschiderea portalului de gestionare. Te rugăm să încerci din nou.');
    } finally {
      this.menuOpen.set(false);
    }
  }

  toggleMenu() {
    this.menuOpen.update(v => !v);
  }

  closeMenu() {
    this.menuOpen.set(false);
  }

  goBack() {
    // Preserve drawer state when navigating back to landing
    if (this.backRoute === '/') {
      this.router.navigate([this.backRoute], { queryParams: { drawer: 'open' } });
    } else {
      this.router.navigate([this.backRoute]);
    }
  }

  async loadChildrenFromDrive() {
    this.googleDrive.isInitialSync.set(true);
    try {
      const data = await this.googleDrive.loadFromDrive();
      if (data && data.children && data.children.length > 0) {
        const event = new CustomEvent('driveSyncData', {
          detail: {
            children: data.children,
            measurements: data.measurements || [],
            vaccineDoneMap: data.vaccineDoneMap || {},
            medicines: data.medicines || [],
            diapers: data.diapers || [],
            foods: data.foods || [],
            childDiversificare: data.childDiversificare || [],
            childTeeth: data.childTeeth || [],
            feedings: data.feedings || [],
            formulas: data.formulas || [],
            sleeps: data.sleeps || [],
            developments: data.developments || [],
            activeChildId: data.activeChildId || null
          }
        });
        window.dispatchEvent(event);
        // Închidem loader-ul după ce primim datele
        setTimeout(() => this.googleDrive.isInitialSync.set(false), 100);
      } else {
        this.googleDrive.syncMode.set('sync');
        this.googleDrive.isInitialSync.set(false);
        this.showFeedback('Conectat. Sincronizarea automată este activă.', 'success');
      }
    } catch (error) {
      console.error('Error loading children from Drive:', error);
      this.googleDrive.syncMode.set('sync');
      this.googleDrive.isInitialSync.set(false);
    }
  }

  private showFeedback(message: string, type: 'success' | 'error' | 'warning') {
    this.feedback = { message, type, visible: true };
    setTimeout(() => {
      this.feedback.visible = false;
    }, 4000);
  }

  // Detect if user is on iOS and if running as PWA
  private detectIOSAndPWA() {
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    const isInStandaloneMode = ('standalone' in window.navigator) && (window.navigator as any).standalone;
    
    this.isIOS.set(isIOSDevice);
    this.isPWA.set(isInStandaloneMode || window.matchMedia('(display-mode: standalone)').matches);
    
    // Show iOS install banner if on iOS Safari and not in PWA mode
    const dismissed = localStorage.getItem('iosInstallBannerDismissed');
    if (isIOSDevice && !this.isPWA() && !dismissed) {
      // Delay showing banner
      setTimeout(() => {
        this.showIOSInstallBanner.set(true);
      }, 5000);
    }
  }

  dismissIOSInstallBanner() {
    this.showIOSInstallBanner.set(false);
    localStorage.setItem('iosInstallBannerDismissed', 'true');
  }

  // Check notification status
  private checkNotificationStatus() {
    if ('Notification' in window) {
      this.notificationPermission.set(Notification.permission);
      // Show banner if not granted and not dismissed
      const dismissed = localStorage.getItem('notificationBannerDismissed');
      if (Notification.permission === 'default' && !dismissed) {
        setTimeout(() => this.showNotificationBanner.set(true), 2000);
      }
    }
  }

  // Request PWA Notifications Permission
  requestNotificationPermission() {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        this.showFeedback('✅ Notificări push deja activate!', 'success');
      } else if (Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
          this.notificationPermission.set(permission);
          if (permission === 'granted') {
            this.toast.success('✅ Notificări push activate!', 3000);
            this.showFeedback('✅ Notificări push activate!', 'success');
            this.showNotificationBanner.set(false);
          } else if (permission === 'denied') {
            this.showFeedback('❌ Permisiunea pentru notificări a fost refuzată', 'error');
          }
          this.closeMenu();
        });
      } else if (Notification.permission === 'denied') {
        this.showFeedback('❌ Notificările sunt dezactivate în setări. Activează-le în browser.', 'error');
      }
    } else {
      this.showFeedback('⚠️ Notificările nu sunt suportate pe dispozitivul tău', 'error');
    }
  }

  dismissNotificationBanner() {
    this.showNotificationBanner.set(false);
    localStorage.setItem('notificationBannerDismissed', 'true');
  }
}
