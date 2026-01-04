import { ErrorHandler, Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { ToastService } from '../services/toast.service';
import { AnalyticsService } from '../services/analytics.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private toast = inject(ToastService);
  private analytics = inject(AnalyticsService);

  handleError(error: Error): void {
    const errorMessage = error.message || error.toString();
    const stack = error.stack || '';

    // Log to console in development
    if (!environment.production) {
      console.error('🔴 Global Error:', error);
      console.error('Stack:', stack);
    }

    // Track error in analytics
    this.analytics.trackError(errorMessage);

    // Log to external service in production
    if (environment.production && environment.features.enableErrorTracking) {
      this.logToExternalService(errorMessage, stack, error);
    }

    // Don't show toast for internal/code errors - only for user-facing errors
    if (!this.isInternalError(error)) {
      this.showUserError(error);
    }
  }

  /**
   * Determines if an error is internal (code-related) vs user-facing (network, auth, etc)
   * Internal errors are logged but not shown in toast
   */
  private isInternalError(error: Error): boolean {
    const message = error.message || '';
    
    // List of internal error patterns that shouldn't show in toast
    const internalPatterns = [
      'Cannot read property',
      'Cannot set property',
      'is not a function',
      'is not defined',
      'Maximum call stack',
      'Unexpected token',
      'JSON.parse',
      'TypeError',
      'ReferenceError',
      'Uncaught',
      'at ',  // Stack trace indicators
      'Signal',
      'subscri',
      'NgZone',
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
    
    console.error('📊 [Error Tracking]', errorData);
    
    // Could also send to custom endpoint:
    // fetch('/api/log-error', {
    //   method: 'POST',
    //   body: JSON.stringify(errorData),
    // }).catch(() => {});
  }

  private showUserError(error: Error): void {
    // Customize message based on error type
    let userMessage = 'A apărut o eroare. Te rugăm să încerci din nou.';
    
    if (error.message?.includes('NetworkError') || error.message?.includes('Failed to fetch')) {
      userMessage = 'Eroare de conexiune. Verifică conexiunea la internet.';
    } else if (error.message?.includes('timeout')) {
      userMessage = 'Cererea a expirat. Te rugăm să încerci din nou.';
    } else if (error.message?.includes('Unauthorized') || error.message?.includes('401')) {
      userMessage = 'Sesiune expirată. Te rugăm să te autentifici din nou.';
    } else if (error.message?.includes('403') || error.message?.includes('Forbidden')) {
      userMessage = 'Nu ai permisiunea să accesezi această resursă.';
    }
    
    this.toast.error(userMessage);
  }
}
