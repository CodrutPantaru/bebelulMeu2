import { Injectable, inject } from '@angular/core';
import { ToastService } from './toast.service';
import { TranslateService } from '@ngx-translate/core';

export interface TimerAlert {
  id: string;
  title: string;
  timeRemaining: number; // in seconds
  totalTime: number; // in seconds
  thresholdSeconds?: number; // how many seconds before expiry to alert (default 60)
  notificationSent?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TimerNotificationService {
  private toast = inject(ToastService);
  private translate = inject(TranslateService);
  
  private activeAlerts = new Map<string, TimerAlert>();
  private notificationSentAlerts = new Set<string>();
  private checkInterval: any = null;

  /**
   * Register a timer for notification monitoring
   * @param id Unique identifier for the timer
   * @param title Display title for the timer
   * @param timeRemaining Seconds remaining
   * @param totalTime Total duration in seconds
   * @param thresholdSeconds How many seconds before expiry to send notification (default: 60)
   */
  registerTimer(
    id: string,
    title: string,
    timeRemaining: number,
    totalTime: number,
    thresholdSeconds: number = 60
  ): void {
    this.activeAlerts.set(id, {
      id,
      title,
      timeRemaining,
      totalTime,
      thresholdSeconds,
      notificationSent: false
    });

    if (!this.checkInterval) {
      this.startMonitoring();
    }
  }

  /**
   * Update timer status
   */
  updateTimer(id: string, timeRemaining: number): void {
    const alert = this.activeAlerts.get(id);
    if (alert) {
      alert.timeRemaining = timeRemaining;
    }
  }

  /**
   * Remove a timer from monitoring
   */
  unregisterTimer(id: string): void {
    this.activeAlerts.delete(id);
    this.notificationSentAlerts.delete(id);

    if (this.activeAlerts.size === 0) {
      this.stopMonitoring();
    }
  }

  /**
   * Clear all timers
   */
  clearAll(): void {
    this.activeAlerts.clear();
    this.notificationSentAlerts.clear();
    this.stopMonitoring();
  }

  private startMonitoring(): void {
    // Check every 5 seconds
    this.checkInterval = setInterval(() => {
      this.checkAlerts();
    }, 5000);
  }

  private stopMonitoring(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  private checkAlerts(): void {
    for (const [id, alert] of this.activeAlerts.entries()) {
      const threshold = alert.thresholdSeconds || 60;
      
      // Check if timer is within threshold and notification hasn't been sent
      if (
        alert.timeRemaining <= threshold &&
        alert.timeRemaining > 0 &&
        !this.notificationSentAlerts.has(id)
      ) {
        this.sendTimerNotification(alert);
        this.notificationSentAlerts.add(id);
      }

      // Remove expired timers
      if (alert.timeRemaining <= 0) {
        this.sendTimerExpiredNotification(alert);
        this.unregisterTimer(id);
      }
    }
  }

  private sendTimerNotification(alert: TimerAlert): void {
    const minutes = Math.ceil(alert.timeRemaining / 60);
    const timeText = minutes === 1 
      ? this.translate.instant('timers.oneMinute')
      : this.translate.instant('timers.minutes', { count: minutes });

    const message = this.translate.instant('timers.aboutToExpire', {
      title: alert.title,
      time: timeText
    });

    // Show toast notification
    this.toast.warning(message, 6000);
  }

  private sendTimerExpiredNotification(alert: TimerAlert): void {
    const message = this.translate.instant('timers.timerExpired', {
      title: alert.title
    });

    // Show toast with longer duration
    this.toast.warning(message, 8000);
  }
}
