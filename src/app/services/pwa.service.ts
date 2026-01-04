import { Injectable, ApplicationRef, signal } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter, map } from 'rxjs/operators';
import { concat, interval } from 'rxjs';
import { first } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class PwaService {
  private promptEvent: any;
  showInstallModal = signal<boolean>(false);

  constructor(
    private swUpdate: SwUpdate,
    private appRef: ApplicationRef
  ) {
    this.checkForUpdates();
    this.setupInstallPrompt();
    this.checkAndShowInstallPrompt();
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

    everySixHoursOnceAppIsStable$.subscribe(() => {
      this.swUpdate.checkForUpdate();
    });

    // Handle version updates
    this.swUpdate.versionUpdates
      .pipe(
        filter((evt): evt is VersionReadyEvent => evt.type === 'VERSION_READY'),
        map(evt => ({
          type: 'UPDATE_AVAILABLE',
          current: evt.currentVersion,
          available: evt.latestVersion,
        }))
      )
      .subscribe(evt => {
        if (confirm('O versiune nouă este disponibilă. Doriți să actualizați?')) {
          window.location.reload();
        }
      });
  }

  // Setup install prompt for PWA
  private setupInstallPrompt() {
    window.addEventListener('beforeinstallprompt', (e: any) => {
      e.preventDefault();
      this.promptEvent = e;
      // Show modal when install prompt is available
      this.showInstallModal.set(true);
    });
  }

  // Check and show install prompt on load
  private checkAndShowInstallPrompt() {
    setTimeout(() => {
      // If PWA can be installed and not already installed, show modal
      if (this.canInstall() && !this.isInstalled()) {
        this.showInstallModal.set(true);
      }
    }, 2000); // Wait 2 seconds for app to fully load
  }

  // Trigger install prompt
  public installPwa(): void {
    if (this.promptEvent) {
      this.promptEvent.prompt();
      this.promptEvent.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('User accepted the install prompt');
        }
        this.promptEvent = null;
      });
    }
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
}
