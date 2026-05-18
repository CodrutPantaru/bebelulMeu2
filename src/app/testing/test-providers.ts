import { importProvidersFrom } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { EMPTY, Observable, of } from 'rxjs';
import { TranslateLoader, TranslateModule } from '@ngx-translate/core';

class TestTranslateLoader implements TranslateLoader {
  getTranslation(): Observable<Record<string, string>> {
    return of({});
  }
}

if (typeof window !== 'undefined' && !window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}

export const testAppProviders = [
  provideHttpClient(),
  provideRouter([]),
  provideNoopAnimations(),
  {
    provide: SwUpdate,
    useValue: {
      isEnabled: false,
      versionUpdates: EMPTY,
      checkForUpdate: () => Promise.resolve(false),
      activateUpdate: () => Promise.resolve(false),
    },
  },
  importProvidersFrom(
    TranslateModule.forRoot({
      fallbackLang: 'ro',
      loader: {
        provide: TranslateLoader,
        useClass: TestTranslateLoader,
      },
    })
  ),
];
