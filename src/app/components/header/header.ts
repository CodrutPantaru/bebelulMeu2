import { CommonModule } from '@angular/common';
import { Component, inject, effect, Input, signal, HostListener, ElementRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { GoogleDriveService } from '../../services/google-drive.service';
import { StorageService } from '../../services/storage.service';
import { PwaService } from '../../services/pwa.service';
import { MeasurementService } from '../../services/measurement.service';
import { MedicineService } from '../../services/medicine.service';
import { DiaperService } from '../../services/diaper.service';
import { DiversificareService } from '../../services/diversificare.service';
import { TeethingService } from '../../services/teething.service';
import { FeedingService } from '../../services/feeding.service';
import { FormulaService } from '../../services/formula.service';
import { SleepService } from '../../services/sleep.service';
import { DevelopmentService } from '../../services/development.service';
import { TreatmentService } from '../../services/treatment.service';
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
  @Input() logoSrc: string = 'assets/icons/appHeader.png';
  @Input() showBack: boolean = false;
  @Input() backRoute: string = '/';
  @Input() bgGradient: string = 'from-blue-50 to-slate-50';
  @Input() breastfeedingDuration: string = '';
  @Input() isBreastfeedingActive: boolean = false;

  storage = inject(StorageService);
  googleDrive = inject(GoogleDriveService);
  measurementService = inject(MeasurementService);
  medicineService = inject(MedicineService);
  diaperService = inject(DiaperService);
  diversificareService = inject(DiversificareService);
  teethingService = inject(TeethingService);
  feedingService = inject(FeedingService);
  formulaService = inject(FormulaService);
  sleepService = inject(SleepService);
  developmentService = inject(DevelopmentService);
  treatmentService = inject(TreatmentService);
  pwa = inject(PwaService);
  auth = inject(AuthService);
  private router = inject(Router);
  private stripe = inject(StripeService);
  private toast = inject(ToastService);
  private elementRef = inject(ElementRef);
  modal = inject(ModalService);
  menuOpen = signal(false);
  isLoggingOut = signal(false);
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
    // Effect removed - sync modal in AppComponent handles Drive connection flow
    
    // Detect iOS and PWA mode
    this.detectIOSAndPWA();
    
    // Check notification permission at startup
    this.checkNotificationStatus();
  }

  async logout() {
    this.isLoggingOut.set(true);
    try {
      // Deconectare de la Google Drive
      this.googleDrive.signOut();
      // Șterge starea de sincronizare salvată
      localStorage.removeItem('sync_prompt_dismissed_v1');
      // Așteaptă un pic pentru a finaliza cleanup-ul
      await new Promise(resolve => setTimeout(resolve, 300));
      // Deconectare de la Supabase
      await this.auth.signOut();
      this.router.navigate(['/login']);
    } catch (err) {
      // Error handled silently
    } finally {
      this.isLoggingOut.set(false);
      this.closeMenu();
    }
  }

  async openPortal() {
    this.closeMenu();
    
    // Doar utilizatorii Pro cu subscripție pot accesa portalul Stripe
    // (lifetime nu are nevoie, free/trial trebuie să facă upgrade)
    if (!this.auth.isPro() || this.auth.planStatus() === 'lifetime') {
      return;
    }
    
    try {
      await this.stripe.openCustomerPortal();
    } catch (err) {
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
    // Doar inițiază conectarea; alegerea modului de sincronizare se face în modalul dedicat
    this.googleDrive.login();
  }

  async manualSync() {
    this.closeMenu();
    if (!this.googleDrive.isLoggedIn()) {
      this.toast.error('Nu ești conectat la Google Drive');
      return;
    }
    
    this.toast.info('Sincronizare în curs...', 2000);
    try {
      // Colectăm toate datele
      const data = {
        children: this.storage.children(),
        measurements: this.measurementService.getAllMeasurements()(),
        vaccineDoneMap: this.storage.vaccineDoneMap(),
        medicines: this.medicineService.getAll()(),
        diapers: this.diaperService.allDiapers(),
        foods: this.diversificareService.getFoods()(),
        childDiversificare: this.diversificareService.getChildDiversificare()(),
        childTeeth: this.teethingService.exportData(),
        feedings: this.feedingService.exportData(),
        formulas: this.formulaService.exportData(),
        sleeps: this.sleepService.exportData(),
        developments: this.developmentService.exportData(),
        treatments: this.treatmentService.allTreatments(),
        treatmentDoses: this.treatmentService.allDoses()
      };
      await this.googleDrive.syncToDrive(data);
      this.toast.success('✅ Sincronizare reușită!', 3000);
    } catch (err) {
      this.toast.error('❌ Eroare la sincronizare');
    }
  }

  logoutFromDrive() {
    this.closeMenu();
    this.googleDrive.signOut();
    localStorage.removeItem('sync_prompt_dismissed_v1');
    this.toast.success('Deconectat de la Google Drive', 2000);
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
