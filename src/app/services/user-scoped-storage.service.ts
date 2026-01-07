import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';

@Injectable({ providedIn: 'root' })
export class UserScopedStorageService {
  private supabase = inject(SupabaseService).getClient();
  private userId = signal<string | null>(null);

  constructor() {
    // Prime with current session
    this.supabase.auth.getSession().then(({ data }) => {
      this.userId.set(data.session?.user?.id ?? null);
    });

    // React to auth changes
    this.supabase.auth.onAuthStateChange((_event, session) => {
      this.userId.set(session?.user?.id ?? null);
    });
  }

  scope = computed(() => this.userId() ?? 'guest');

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
