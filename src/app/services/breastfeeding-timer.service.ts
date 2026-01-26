import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { StorageService } from './storage.service';
import { TimerNotificationService } from './timer-notification.service';

export interface BreastfeedingTimerState {
  startTime: number | null;
  elapsed: number;
  isActive: boolean;
  side: 'left' | 'right' | 'both';
  leftDuration: number;
  rightDuration: number;
  completed: boolean;
  finalDuration: number;
  finalVolume: number;
  childId: string | null;
  timerId: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class BreastfeedingTimerService {
  private storage = inject(StorageService);
  private timerNotification = inject(TimerNotificationService);

  // State signals
  private state = signal<BreastfeedingTimerState>({
    startTime: null,
    elapsed: 0,
    isActive: false,
    side: 'left',
    leftDuration: 0,
    rightDuration: 0,
    completed: false,
    finalDuration: 0,
    finalVolume: 0,
    childId: null,
    timerId: null
  });

  // Public computed signals
  startTime = computed(() => this.state().startTime);
  elapsed = computed(() => this.state().elapsed);
  isActive = computed(() => this.state().isActive);
  side = computed(() => this.state().side);
  leftDuration = computed(() => this.state().leftDuration);
  rightDuration = computed(() => this.state().rightDuration);
  completed = computed(() => this.state().completed);
  finalDuration = computed(() => this.state().finalDuration);
  finalVolume = computed(() => this.state().finalVolume);
  childId = computed(() => this.state().childId);
  timerId = computed(() => this.state().timerId);

  private timerInterval: any = null;
  private notificationInterval = signal(30); // minutes

  constructor() {
    // Restore state from storage on init
    this.restoreState();
  }

  /**
   * Pornește timerul de alăptare
   */
  start(childId: string, side: 'left' | 'right' | 'both' = 'left'): void {
    if (this.isActive()) {
      console.warn('Timer is already running');
      return;
    }

    const now = Date.now();
    this.state.update(s => ({
      ...s,
      startTime: now,
      elapsed: 0,
      isActive: true,
      side,
      leftDuration: side === 'left' || side === 'both' ? 0 : s.leftDuration,
      rightDuration: side === 'right' || side === 'both' ? 0 : s.rightDuration,
      completed: false,
      childId,
      timerId: null
    }));

    this.startInterval();
    this.saveState();
  }

  /**
   * Oprește timerul și calculează rezultatul final
   */
  stop(): void {
    if (!this.isActive()) return;

    this.stopInterval();

    const currentState = this.state();
    const totalDuration = currentState.elapsed;
    const volume = this.calculateVolume(totalDuration);

    this.state.update(s => ({
      ...s,
      isActive: false,
      completed: true,
      finalDuration: totalDuration,
      finalVolume: volume
    }));

    this.saveState();
  }

  /**
   * Resetează timerul
   */
  reset(): void {
    this.stopInterval();
    
    this.state.update(s => ({
      ...s,
      startTime: null,
      elapsed: 0,
      isActive: false,
      leftDuration: 0,
      rightDuration: 0,
      completed: false,
      finalDuration: 0,
      finalVolume: 0,
      timerId: null
    }));

    this.clearState();
  }

  /**
   * Schimbă partea de alăptare (stânga/dreapta/ambele)
   */
  switchSide(newSide: 'left' | 'right' | 'both'): void {
    if (!this.isActive()) return;

    this.state.update(s => {
      const currentElapsed = s.elapsed;
      
      // Actualizează duratele pe partea curentă
      if (s.side === 'left') {
        return { ...s, side: newSide, leftDuration: currentElapsed };
      } else if (s.side === 'right') {
        return { ...s, side: newSide, rightDuration: currentElapsed };
      } else {
        // 'both' - distribuie timpul egal
        return {
          ...s,
          side: newSide,
          leftDuration: Math.floor(currentElapsed / 2),
          rightDuration: Math.floor(currentElapsed / 2)
        };
      }
    });

    this.saveState();
  }

  /**
   * Obține durata formatată (HH:MM:SS)
   */
  getFormattedDuration(): string {
    const seconds = Math.floor(this.elapsed() / 1000);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }

  /**
   * Obține durata finală formatată
   */
  getFormattedFinalDuration(): string {
    const seconds = Math.floor(this.finalDuration() / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }

  /**
   * Calculează volumul de lapte în funcție de timp
   */
  private calculateVolume(durationMs: number): number {
    const minutes = durationMs / 1000 / 60;
    // Estimare: ~5-8ml pe minut în primele luni
    // Această formulă poate fi ajustată în funcție de vârsta copilului
    const mlPerMinute = 6;
    return Math.round(minutes * mlPerMinute);
  }

  /**
   * Pornește intervalul de actualizare
   */
  private startInterval(): void {
    this.stopInterval(); // Asigură-te că nu există interval activ

    this.timerInterval = setInterval(() => {
      this.state.update(s => {
        if (!s.startTime || !s.isActive) return s;
        
        const now = Date.now();
        const newElapsed = now - s.startTime;
        
        return { ...s, elapsed: newElapsed };
      });
    }, 100); // Update every 100ms for smooth display
  }

  /**
   * Oprește intervalul de actualizare
   */
  private stopInterval(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  /**
   * Salvează starea în localStorage
   */
  private saveState(): void {
    const currentState = this.state();
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('breastfeeding_timer_state', JSON.stringify(currentState));
    }
  }

  /**
   * Restaurează starea din localStorage
   */
  private restoreState(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = localStorage.getItem('breastfeeding_timer_state');
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as BreastfeedingTimerState;
          
          // Dacă timerul era activ, recalculează elapsed time
          if (parsed.isActive && parsed.startTime) {
            const now = Date.now();
            parsed.elapsed = now - parsed.startTime;
            this.state.set(parsed);
            this.startInterval();
          } else {
            this.state.set(parsed);
          }
        } catch (error) {
          console.error('Failed to restore breastfeeding timer state:', error);
        }
      }
    }
  }

  /**
   * Șterge starea salvată
   */
  private clearState(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.removeItem('breastfeeding_timer_state');
    }
  }

  /**
   * Cleanup on service destroy
   */
  ngOnDestroy(): void {
    this.stopInterval();
  }
}
