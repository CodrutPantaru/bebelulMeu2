import { Injectable, computed, inject } from '@angular/core';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class UserScopedStorageService {
  private auth = inject(AuthService);

  scope = computed(() => this.auth.user()?.id ?? 'guest');

  scopeKey(base: string): string {
    return `${base}__${this.scope()}`;
  }

  getItem(base: string): string | null {
    const scopedKey = this.scopeKey(base);
    const scoped = localStorage.getItem(scopedKey);
    if (scoped !== null) {
      return scoped;
    }

    const legacy = localStorage.getItem(base);
    if (legacy !== null) {
      localStorage.setItem(scopedKey, legacy);
      return legacy;
    }

    return null;
  }

  setItem(base: string, value: string) {
    localStorage.setItem(this.scopeKey(base), value);
  }

  removeItem(base: string) {
    localStorage.removeItem(this.scopeKey(base));
  }
}
