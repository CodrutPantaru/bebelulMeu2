import { ErrorHandler, Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { ToastService } from '../services/toast.service';
import { AnalyticsService } from '../services/analytics.service';
import { TranslateService } from '@ngx-translate/core';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private toast = inject(ToastService);
  private analytics = inject(AnalyticsService);
  private translate = inject(TranslateService);

  handleError(error: Error): void {
    const errorMessage = error.message || error.toString();
    const stack = error.stack || '';

    // Track error in analytics
    this.analytics.trackError(errorMessage);

    // Log to external service in production
    if (environment.production && environment.features.enableErrorTracking) {
      this.logToExternalService(errorMessage, stack, error);
    }

    // Always log to console for debugging
    console.error('Global Error Handler:', error);

    // Show user-facing errors in toast
    if (!this.isInternalFrameworkError(error)) {
      this.showUserError(error);
    }
  }

  /**
   * Determines if an error is an internal framework/signal error that shouldn't be shown to user
   * Only truly internal framework errors should be filtered here
   */
  private isInternalFrameworkError(error: Error): boolean {
    const message = error.message || '';
    
    // Only filter out truly internal framework errors
    const internalPatterns = [
      'Signal',
      'subscri',
      'NgZone',
      'zone.js',
      'change detection',
      'ExpressionChangedAfterItHasBeenCheckedError',
      'ViewDestroyedError',
      'Cannot read properties of undefined',
      'undefined is not an object',
      'originalPrompt'
    ];
    
    return internalPatterns.some(pattern => message.includes(pattern));
  }

  private logToExternalService(message: string, stack: string, error: Error): void {
    // Send to error tracking service
    // Integrate Sentry: https://docs.sentry.io/platforms/javascript/guides/angular/
    // Example:
    // import * as Sentry from '@sentry/angular';
    // Sentry.captureException(error);
    
    // For now, log structured data
    const errorData = {
      message,
      stack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
    };
    
    // Could also send to custom endpoint:
    // fetch('/api/log-error', {
    //   method: 'POST',
    //   body: JSON.stringify(errorData),
    // }).catch(() => {});
  }

  private showUserError(error: Error): void {
    // Customize message based on error type
    let userMessage = this.translate.instant('toasts.error.genericError');
    
    if (error.message?.includes('NetworkError') || error.message?.includes('Failed to fetch')) {
      userMessage = this.translate.instant('toasts.error.connectionError');
    } else if (error.message?.includes('timeout')) {
      userMessage = 'Cererea a expirat.';
    } else if (error.message?.includes('Unauthorized') || error.message?.includes('401')) {
      userMessage = 'Sesiune expirată. Te rugăm să te autentifici din nou.';
    } else if (error.message?.includes('403') || error.message?.includes('Forbidden')) {
      userMessage = 'Nu ai permisiunea să accesezi această resursă.';
    } else if (error.message?.includes('Cannot read property') || error.message?.includes('undefined')) {
      userMessage = 'Date incomplete sau invalide. Încearcă din nou sau contactează suportul.';
    }
    
    this.toast.error(userMessage);
  }
}
