import { Injectable, inject } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config/supabase.config';
import { SecureStorageService } from './secure-storage.service';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private client: SupabaseClient;
  private secureStorage = inject(SecureStorageService);

  // Synchronous in-memory storage used by Supabase auth
  private memoryStore = new Map<string, string>();
  private storage = {
    getItem: (key: string): string | null => {
      return this.memoryStore.has(key) ? this.memoryStore.get(key)! : null;
    },
    setItem: (key: string, value: string): void => {
      this.memoryStore.set(key, value);
      // Mirror to encrypted storage asynchronously
      try {
        // Store raw string to preserve exact format expected by Supabase
        void this.secureStorage.setItem(key, value);
      } catch {
        // noop
      }
    },
    removeItem: (key: string): void => {
      this.memoryStore.delete(key);
      try {
        this.secureStorage.removeItem(key);
      } catch {
        // noop
      }
    }
  };

  private storageKey: string | null = null;
  private rehydrated = false;
  private waiters: Array<(ready: boolean) => void> = [];

  constructor() {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      // Missing configuration
    }
    this.storageKey = this.computeDefaultStorageKey(SUPABASE_URL);

    this.client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        storage: this.storage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    });

    // Attempt rehydration from encrypted storage on startup (fire-and-forget)
    void this.rehydrateSessionFromSecureStorage();
  }

  getClient() {
    return this.client;
  }

  private computeDefaultStorageKey(url: string): string | null {
    try {
      const host = new URL(url).host; // e.g., onpmkgcrxyfkwpkdqxep.supabase.co
      const projectRef = host.split('.')[0];
      return `sb-${projectRef}-auth-token`;
    } catch {
      return null;
    }
  }

  private async rehydrateSessionFromSecureStorage(): Promise<void> {
    if (!this.storageKey) return;
    // Load raw storage string if present
    const raw = await this.secureStorage.getItem<string>(this.storageKey);
    if (raw && typeof raw === 'string') {
      // Populate the in-memory store so Supabase can recover the session
      this.memoryStore.set(this.storageKey, raw);
      try {
        // Trigger an immediate session recovery
        await this.client.auth.getSession();
      } catch {
        // ignore
      }
    }
    // Mark rehydration complete and notify waiters
    this.rehydrated = true;
    this.waiters.forEach(fn => {
      try { fn(true); } catch {}
    });
    this.waiters = [];
  }

  isRehydrationReady(): boolean {
    return this.rehydrated;
  }

  async waitForRehydration(timeoutMs = 1500): Promise<void> {
    if (this.rehydrated) return;
    let resolved = false;
    return new Promise<void>(resolve => {
      const done = () => { if (!resolved) { resolved = true; resolve(); } };
      this.waiters.push(() => done());
      setTimeout(done, timeoutMs);
    });
  }
}
