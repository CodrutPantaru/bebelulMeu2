import { Injectable, signal, computed, inject, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { SupabaseService } from './supabase.service';
import { StorageService } from './storage.service';
import { PlatformConfigService } from './platform-config.service';
import { Session } from '@supabase/supabase-js';

@Injectable({ providedIn: 'root' })
export class AuthService implements OnDestroy {
  private supabase = inject(SupabaseService).getClient();
  private router = inject(Router);
  private storage = inject(StorageService);
  private translate = inject(TranslateService);
  private platformConfig = inject(PlatformConfigService);
  private visibilityChangeListener: (() => void) | null = null;

  session = signal<Session | null>(null);
  loading = signal<boolean>(true);
  user = computed(() => this.session()?.user ?? null);
  private appMeta = computed(() => {
    const u = this.session()?.user as any;
    const app = u?.app_metadata ?? {};
    const raw = u?.raw_app_meta_data ?? u?.raw_app_meta_data ?? {};
    return ({ ...(app || {}), ...(raw || {}) }) as { plan?: string; plan_status?: string; stripe_customer_id?: string } | undefined;
  });

  private userMeta = computed(() => {
    const u = this.session()?.user as any;
    const meta = u?.user_metadata ?? {};
    const raw = u?.raw_user_meta_data ?? u?.raw_user_meta_data ?? {};
    return ({ ...(meta || {}), ...(raw || {}) }) as { trial_started_at?: string; trial_ends_at?: string; trial_status?: string } | undefined;
  });

  plan = computed(() => this.appMeta()?.plan ?? 'free');
  planStatus = computed(() => this.appMeta()?.plan_status ?? 'inactive');
  isPro = computed(() => {
    const plan = this.plan();
    const status = this.planStatus();
    const activeStatuses = ['active', 'lifetime', 'trialing'];
    return plan === 'pro' && activeStatuses.includes(status);
  });

  trialStartedAt = computed(() => {
    const value = this.userMeta()?.trial_started_at;
    return value ? new Date(value) : null;
  });

  trialEndsAt = computed(() => {
    const value = this.userMeta()?.trial_ends_at;
    return value ? new Date(value) : null;
  });

  trialStatus = computed(() => {
    const status = this.userMeta()?.trial_status;
    const endsAt = this.trialEndsAt();
    // If we have an explicit endsAt, derive status from it (authoritative)
    if (endsAt) {
      if (endsAt.getTime() > Date.now()) return 'active';
      return 'expired';
    }
    // Fallback to stored status if no endsAt is present
    if (status) return status;
    return 'inactive';
  });

  isTrialActive = computed(() => {
    const ends = this.trialEndsAt();
    return !!ends && ends.getTime() > Date.now();
  });

  hasUsedTrial = computed(() => {
    const meta = this.userMeta();
    return !!(meta?.trial_ends_at || meta?.trial_status);
  });

  trialDaysLeft = computed(() => {
    const ends = this.trialEndsAt();
    if (!ends) return null;
    const diffMs = ends.getTime() - Date.now();
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return Math.max(days, 0);
  });

  hasProAccess = computed(() => {
    // On ad-supported platform (miobebe.com), all features are free
    if (!this.platformConfig.hasUpgradeFeatures) {
      return true;
    }
    // On premium platform (bebelulmeu.ro), require PRO or active trial
    return this.isPro() || this.isTrialActive();
  });

  accessLabel = computed(() => {
    if (this.isPro()) return 'PRO';
    if (this.isTrialActive()) return 'TRIAL';
    return 'FREE';
  });

  stripeCustomerId = computed(() => this.appMeta()?.stripe_customer_id ?? null);

  constructor() {
    this.supabase.auth.getSession().then(({ data }) => {
      this.session.set(data.session);
      this.loading.set(false);
    });

    this.supabase.auth.onAuthStateChange((_, session) => {
      this.session.set(session);
      this.loading.set(false);
    });

    // Refresh session when page becomes visible again
    if (typeof window !== 'undefined') {
      this.visibilityChangeListener = () => {
        if (!document.hidden && this.session()) {
          this.refreshSession().catch(() => {});
        }
      };
      document.addEventListener('visibilitychange', this.visibilityChangeListener);
    }
  }

  ngOnDestroy() {
    if (this.visibilityChangeListener) {
      document.removeEventListener('visibilitychange', this.visibilityChangeListener);
    }
  }

  async signIn(email: string, password: string) {
    const { error, data } = await this.supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    this.session.set(data.session);
    return data;
  }

  async signUp(email: string, password: string) {
    const { error, data } = await this.supabase.auth.signUp({ 
      email, 
      password,
      options: {
        emailRedirectTo: window.location.origin
      }
    });
    
    if (error) throw error;
    
    // Supabase returns success but no session if email already exists
    // This happens when email confirmation is required
    if (!data.session && !data.user?.identities?.length) {
      throw new Error(this.translate.instant('auth.errors.emailAlreadyRegistered'));
    }
    
    this.session.set(data.session);
    return data;
  }

  async startTrial(days = 10) {
    const user = this.user();
    if (!user) {
      throw new Error(this.translate.instant('auth.errors.authRequiredForTrial'));
    }

    const clampedDays = Math.min(Math.max(Math.floor(days), 1), 30);

    const accessToken = this.session()?.access_token ?? null;

    const invokeOptions: any = { body: { days: clampedDays } };
    if (accessToken) {
      invokeOptions.headers = { Authorization: `Bearer ${accessToken}` };
    }

    const { data, error } = await this.supabase.functions.invoke('start-trial', invokeOptions);

    if (error) {
      throw new Error(error.message || this.translate.instant('auth.errors.couldNotStartTrial'));
    }

    await this.refreshSession();
    return { trialEndsAt: data?.trialEndsAt ? new Date(data.trialEndsAt) : null };
  }

  async signOut() {
    const { error } = await this.supabase.auth.signOut();
    if (error) throw error;
    this.session.set(null);
    this.storage.setActiveChild(null);
  }

  async deleteAccount() {
    const user = this.user();
    if (!user) {
      throw new Error('Not authenticated');
    }

    const accessToken = this.session()?.access_token ?? null;
    const invokeOptions: any = { body: { userId: user.id } };

    if (accessToken) {
      invokeOptions.headers = { Authorization: `Bearer ${accessToken}` };
    }

    const { data, error } = await this.supabase.functions.invoke('delete-account', invokeOptions);

    if (error) {
      throw new Error(error.message || 'Could not delete account');
    }

    if (data && (data as any).error) {
      throw new Error((data as any).error);
    }

    await this.signOut();
  }

  async refreshSession() {
    const { data, error } = await this.supabase.auth.refreshSession();
    if (error) throw error;
    this.session.set(data.session);
    return data;
  }

  async requestPasswordReset(email: string) {
    const redirectTo = `${window.location.origin}/reset-password`;
    const { error } = await this.supabase.auth.resetPasswordForEmail(email, {
      redirectTo
    });
    if (error) throw error;
  }

  async updatePassword(newPassword: string) {
    const { error } = await this.supabase.auth.updateUser({
      password: newPassword
    });
    if (error) throw error;
  }

  requireAuth(redirectTo?: string) {
    if (this.session()) return true;
    return this.router.createUrlTree(['/login'], {
      queryParams: redirectTo ? { redirectTo } : undefined
    });
  }
}
