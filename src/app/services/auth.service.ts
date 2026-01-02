import { Injectable, signal, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SupabaseService } from './supabase.service';
import { Session } from '@supabase/supabase-js';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private supabase = inject(SupabaseService).getClient();
  private router = inject(Router);

  session = signal<Session | null>(null);
  loading = signal<boolean>(true);
  user = computed(() => this.session()?.user ?? null);
  private appMeta = computed(() => (this.session()?.user?.app_metadata as { plan?: string; plan_status?: string } | undefined));
  plan = computed(() => this.appMeta()?.plan ?? 'free');
  planStatus = computed(() => this.appMeta()?.plan_status ?? 'inactive');
  isPro = computed(() => this.plan() === 'pro' && this.planStatus() === 'active');

  constructor() {
    this.supabase.auth.getSession().then(({ data }) => {
      this.session.set(data.session);
      this.loading.set(false);
    });

    this.supabase.auth.onAuthStateChange((_, session) => {
      this.session.set(session);
      this.loading.set(false);
    });
  }

  async signIn(email: string, password: string) {
    const { error, data } = await this.supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    this.session.set(data.session);
    return data;
  }

  async signUp(email: string, password: string) {
    const { error, data } = await this.supabase.auth.signUp({ email, password });
    if (error) throw error;
    this.session.set(data.session);
    return data;
  }

  async signOut() {
    const { error } = await this.supabase.auth.signOut();
    if (error) throw error;
    this.session.set(null);
  }

  requireAuth(redirectTo?: string) {
    if (this.session()) return true;
    return this.router.createUrlTree(['/login'], {
      queryParams: redirectTo ? { redirectTo } : undefined
    });
  }
}
