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

    // Show user-friendly error message
    this.showUserError(error);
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
