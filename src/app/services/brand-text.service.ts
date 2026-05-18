import { Injectable, inject } from '@angular/core';
import { PlatformConfigService } from './platform-config.service';

@Injectable({ providedIn: 'root' })
export class BrandTextService {
  private platformConfig = inject(PlatformConfigService);

  transform<T>(value: T): T {
    return this.transformValue(value) as T;
  }

  replace(value: string): string {
    if (this.platformConfig.isAdSupportedPlatform) {
      return value;
    }

    return value
      .replace(/Mio Bebe/g, 'Bebelul Meu')
      .replace(/MioBebe/g, 'BebelulMeu')
      .replace(/miobebe/g, 'bebelulmeu');
  }

  private transformValue(value: unknown): unknown {
    if (typeof value === 'string') {
      return this.replace(value);
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.transformValue(item));
    }

    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, this.transformValue(item)])
      );
    }

    return value;
  }
}
