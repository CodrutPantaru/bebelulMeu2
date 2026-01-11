import { Injectable, ApplicationRef, signal, OnDestroy } from '@angular/core';
import { ModalService } from './modal.service';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter, map } from 'rxjs/operators';
import { concat, interval, Subject, takeUntil } from 'rxjs';
import { first } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class PwaService implements OnDestroy {
  private promptEvent: any;
  private hasShownThisSession = false;
  private readonly installDismissedKey = 'installPromptDismissed_v2';
  showInstallModal = signal<boolean>(false);
  showInstallCta = signal<boolean>(false);
  private destroy$ = new Subject<void>();

  constructor(
    private swUpdate: SwUpdate,
    private appRef: ApplicationRef,
    private modal: ModalService
  ) {
    this.checkForUpdates();
    this.setupInstallPrompt();
  }

  // Check for updates every 6 hours
  private checkForUpdates() {
    if (!this.swUpdate.isEnabled) {
      return;
    }

    // Wait for app to stabilize, then check every 6 hours
    const appIsStable$ = this.appRef.isStable.pipe(first(isStable => isStable === true));
    const everySixHours$ = interval(6 * 60 * 60 * 1000);
    const everySixHoursOnceAppIsStable$ = concat(appIsStable$, everySixHours$);

    everySixHoursOnceAppIsStable$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.swUpdate.checkForUpdate();
      });

    // Handle version updates
    this.swUpdate.versionUpdates
      .pipe(
        filter((evt): evt is VersionReadyEvent => evt.type === 'VERSION_READY'),
        takeUntil(this.destroy$)
      )
      .subscribe(async evt => {
        const accepted = await this.modal.openConfirm(
          'Actualizare disponibilă',
          'Echipa bebelulmeu.ro a adăugat funcționalități noi. Dorești să reîncarci pentru a beneficia de ele?<br/><br/>' +
          'Vezi noutățile în <a href="/changelog" target="_blank" rel="noopener">Changelog</a>.',
          'Reîncarcă acum',
          'Mai târziu'
        );
        if (accepted) {
          window.location.reload();
        }
      });
  }

  // Setup install prompt for PWA
  private setupInstallPrompt() {
    window.addEventListener('beforeinstallprompt', (e: any) => {
      e.preventDefault();
      this.promptEvent = e;
      if (this.shouldShowInstallCta()) {
        this.hasShownThisSession = true;
        // Prefer a header CTA instead of interruptive modal
        this.showInstallCta.set(true);
        // Keep modal disabled by default; can be re-enabled if needed
        this.showInstallModal.set(false);
      }
    });
  }

  // Trigger install prompt
  public installPwa(): void {
    if (this.promptEvent) {
      this.promptEvent.prompt();
      this.promptEvent.userChoice.then((choiceResult: any) => {
        this.promptEvent = null;
        this.dismissInstallPrompt();
      });
    }
  }

  // Dismiss install prompt for future sessions
  public dismissInstallPrompt(): void {
    this.showInstallModal.set(false);
    this.showInstallCta.set(false);
    // Store timestamp instead of boolean
    localStorage.setItem(this.installDismissedKey, Date.now().toString());
  }

  // Check if app can be installed
  public canInstall(): boolean {
    return !!this.promptEvent;
  }

  // Check if running as installed PWA
  public isInstalled(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches ||
           (window.navigator as any).standalone ||
           document.referrer.includes('android-app://');
  }

  private shouldShowInstallCta(): boolean {
    if (this.isInstalled()) return false;
    if (this.isIOSDevice()) return false; // iOS handled via in-app banner
    if (this.hasShownThisSession) return false;
    
    // Check if dismissed recently (within 7 days)
    const dismissedTimestamp = localStorage.getItem(this.installDismissedKey);
    if (dismissedTimestamp) {
      const daysSinceDismissed = (Date.now() - parseInt(dismissedTimestamp)) / (1000 * 60 * 60 * 24);
      if (daysSinceDismissed < 7) return false;
    }
    
    return true;
  }

  private isIOSDevice(): boolean {
    const userAgent = window.navigator.userAgent.toLowerCase();
    return /iphone|ipad|ipod/.test(userAgent);
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
