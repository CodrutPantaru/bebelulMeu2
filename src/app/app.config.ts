import { ApplicationConfig, provideBrowserGlobalErrorListeners, isDevMode, LOCALE_ID, ErrorHandler, importProvidersFrom, APP_INITIALIZER } from '@angular/core';
import { provideRouter } from '@angular/router';
import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import localeRo from '@angular/common/locales/ro';
import localeIt from '@angular/common/locales/it';
import localeEn from '@angular/common/locales/en';
import { TranslateLoader, TranslateModule } from '@ngx-translate/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { routes } from './app.routes';
import { provideServiceWorker } from '@angular/service-worker';
import { GlobalErrorHandler } from './core/global-error-handler';
import { I18nService } from './services/i18n.service';
import { AuthService } from './services/auth.service';

// Register locales used by date pipes
registerLocaleData(localeRo);
registerLocaleData(localeIt);
registerLocaleData(localeEn);

// Custom loader implementation
export class CustomTranslateLoader implements TranslateLoader {
  constructor(private http: HttpClient) {}

  getTranslation(lang: string): Observable<any> {
    return this.http.get(`assets/i18n/${lang}.json`);
  }
}

function initLanguage(i18n: I18nService): () => void {
  return () => i18n.init();
}

function initAuth(auth: AuthService): () => Promise<void> {
  return () => new Promise((resolve) => {
    // Wait until auth loading is complete
    const checkAuth = () => {
      if (!auth.loading()) {
        resolve();
      } else {
        setTimeout(checkAuth, 50);
      }
    };
    checkAuth();
  });
}

// Keep Angular locale formatting in sync with the chosen app language
export function localeIdFactory(i18nService: I18nService): string {
  const lang = i18nService.getLanguage();
  const localeMap: Record<string, string> = {
    ro: 'ro-RO',
    en: 'en-US',
    it: 'it-IT'
  };

  return localeMap[lang] ?? 'ro-RO';
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(routes),
    provideAnimations(),
    {
      provide: LOCALE_ID,
      useFactory: localeIdFactory,
      deps: [I18nService]
    },
    {
      provide: APP_INITIALIZER,
      multi: true,
      useFactory: initLanguage,
      deps: [I18nService]
    },
    {
      provide: APP_INITIALIZER,
      multi: true,
      useFactory: initAuth,
      deps: [AuthService]
    },
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    importProvidersFrom(
      TranslateModule.forRoot({
        defaultLanguage: 'ro',
        loader: {
          provide: TranslateLoader,
          useClass: CustomTranslateLoader,
          deps: [HttpClient]
        }
      })
    ),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    })
  ]
};
