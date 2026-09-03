import { Component, OnInit, OnDestroy, effect, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { StripeService } from '../../services/stripe.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { ModalService } from '../../services/modal.service';
import { AnalyticsService } from '../../services/analytics.service';
import { environment } from '../../../environments/environment';
import { Header } from '../../components/header/header';
import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { AffiliateAttributionService } from '../../services/affiliate-attribution.service';

@Component({
  selector: 'app-upgrade',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, Header, PageFooterComponent],
  templateUrl: './upgrade.component.html',
  styleUrls: ['./upgrade.component.css']
})
export class UpgradeComponent implements OnInit {
  from = '';
  isLoading = false;
  startingTrial = false;
  trialError = '';
  trialCountdown = signal<string>('');
  private countdownTimer: any = null;
  private toast = inject(ToastService);
  private translate = inject(TranslateService);
  private analytics = inject(AnalyticsService);
  private affiliateAttribution = inject(AffiliateAttributionService);

  getPlans() {
    return [
      {
        id: 'monthly',
        name: this.translate.instant('upgrade.plans.monthly'),
        price: 10,
        interval: this.translate.instant('upgrade.plans.monthlyInterval'),
        priceId: environment.stripe.priceIds.monthly,
        popular: false,
        savings: null,
        discount: 0
      },
      {
        id: 'quarterly',
        name: this.translate.instant('upgrade.plans.quarterly'),
        price: 28,
        interval: this.translate.instant('upgrade.plans.quarterlyInterval'),
        priceId: environment.stripe.priceIds.quarterly,
        popular: false,
        savings: this.translate.instant('upgrade.plans.quarterlyDiscount'),
        discount: 7
      },
      {
        id: 'biannual',
        name: this.translate.instant('upgrade.plans.biannual'),
        price: 53,
        interval: this.translate.instant('upgrade.plans.biannualInterval'),
        priceId: environment.stripe.priceIds.biannual,
        popular: false,
        savings: this.translate.instant('upgrade.plans.biannualDiscount'),
        discount: 12
      },
      {
        id: 'annual',
        name: this.translate.instant('upgrade.plans.annual'),
        price: 100,
        interval: this.translate.instant('upgrade.plans.annualInterval'),
        priceId: environment.stripe.priceIds.annual,
        popular: true,
        savings: this.translate.instant('upgrade.plans.annualDiscount'),
        discount: 17
      },
      {
        id: 'lifetime',
        name: this.translate.instant('upgrade.plans.lifetime'),
        price: 200,
        interval: this.translate.instant('upgrade.plans.lifetimeInterval'),
        priceId: environment.stripe.priceIds.lifetime,
        popular: false,
        savings: this.translate.instant('upgrade.plans.lifetimeAccess'),
        discount: null
      }
    ];
  }

  plans = this.getPlans();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private stripe: StripeService,
    public auth: AuthService,
    public modal: ModalService,
  ) {
    this.from = this.route.snapshot.queryParamMap.get('from') ?? '';

    // Pornește/oprește timer-ul când statusul trialului se schimbă
    effect(() => {
      const active = this.auth.isTrialActive();
      if (active) {
        this.startCountdown();
      } else {
        this.stopCountdown();
        this.trialCountdown.set('');
      }
    });
  }

  async ngOnInit() {
    this.analytics.trackEvent({
      category: 'Conversion Funnel',
      action: 'upgrade_view',
      metadata: this.getFunnelMetadata(),
    });

    try {
      if (this.auth.session()) {
        await this.auth.refreshSession();
      }
    } catch (e) {
      // ignore refresh errors
    }
  }

  ngOnDestroy(): void {
    this.stopCountdown();
  }

  async startTrial() {
    if (!this.auth.user()) {
      this.analytics.trackConversion('trial_login_required', undefined, this.getFunnelMetadata());
      this.router.navigate(['/login'], {
        queryParams: { redirectTo: this.router.url || '/upgrade', trial: '1' },
        replaceUrl: true
      });
      return;
    }

    if (this.auth.isTrialActive()) {
      this.analytics.trackEvent({
        category: 'Conversion Funnel',
        action: 'trial_already_active',
        metadata: this.getFunnelMetadata(),
      });
      return;
    }
    // Prevent starting trial again if user already used it
    if (this.auth.hasUsedTrial()) {
      this.trialError = this.translate.instant('upgrade.errors.alreadyUsedTrial');
      this.analytics.trackEvent({
        category: 'Conversion Funnel',
        action: 'trial_already_used',
        metadata: this.getFunnelMetadata(),
      });
      return;
    }

    this.trialError = '';
    this.startingTrial = true;
    this.analytics.trackConversion('trial_start_attempt', undefined, this.getFunnelMetadata());

    try {
      await this.auth.startTrial(10);
      this.analytics.trackConversion('trial_started', undefined, this.getFunnelMetadata());
    } catch (error) {
      this.trialError = error instanceof Error ? error.message : this.translate.instant('upgrade.errors.cannotStartTrial');
      this.analytics.trackError('trial_start_failed', {
        ...this.getFunnelMetadata(),
        error: this.trialError,
      });
    } finally {
      this.startingTrial = false;
    }
  }

  async startCheckout(priceId: string, planId: string, planName: string, mode: 'subscription' | 'payment' = 'subscription') {
    const plan = this.plans.find((item) => item.id === planId);
    const metadata = this.getFunnelMetadata({ planId, planName, billingMode: mode });

    if (!this.auth.user()) {
      this.analytics.trackConversion('checkout_login_required', plan?.price, metadata);
      this.router.navigate(['/login'], { 
        queryParams: { 
          plan: planName, 
          redirectTo: this.getUpgradeRedirectWithPlan(planId)
        },
        replaceUrl: true
      });
      return;
    }

    this.analytics.trackConversion('begin_checkout', plan?.price, metadata);
    
    // Dacă utilizatorul este în trial (nivel aplicație), pornim checkout cu trial_end
    if (this.auth.isTrialActive()) {
      this.isLoading = true;
      try {
        const trialEnds = this.auth.trialEndsAt();
        const trialEndUnix = trialEnds ? Math.floor(trialEnds.getTime() / 1000) : undefined;
        await this.stripe.startCheckout(
          priceId,
          `${window.location.origin}/?upgraded=1`,
          window.location.href,
          mode,
          { trialEnd: mode === 'subscription' ? trialEndUnix : undefined }
        );
      } catch (error) {
        this.analytics.trackError('checkout_start_failed', {
          ...metadata,
          error: error instanceof Error ? error.message : String(error),
        });
        this.modal.openError(this.translate.instant('modals.errors.paymentError'), this.translate.instant('modals.errors.paymentInitError'));
      } finally {
        this.isLoading = false;
      }
      return;
    }

    // Dacă utilizatorul are deja un abonament activ, programăm schimbarea planului la finalul perioadei curente
    if (this.auth.isPro() && this.auth.planStatus() !== 'lifetime') {
      try {
        this.isLoading = true;
        const result: any = await this.stripe.schedulePlanChange(priceId);

        const end = result?.currentPeriodEnd ? new Date(result.currentPeriodEnd * 1000) : null;
        const endLabel = end ? end.toLocaleString(this.translate.currentLang ||'ro-RO', { dateStyle: 'medium', timeStyle: 'short' }) : '';

        if (result?.unchanged) {
          this.toast.info(this.translate.instant('toasts.success.planActive'));
        } else {
          this.analytics.trackConversion('plan_change_scheduled', plan?.price, metadata);
          const scheduledMsg = result?.reused
            ? 'Schimbarea de plan era deja programată; am actualizat programarea pentru finalul perioadei curente.'
            : 'Planul va fi schimbat la finalul perioadei curente.';
          const withDate = endLabel ? `${scheduledMsg} Intră în vigoare după ${endLabel}.` : scheduledMsg;
          this.toast.success(withDate);
        }
      } catch (_err) {
        this.analytics.trackError('plan_change_failed', {
          ...metadata,
          error: _err instanceof Error ? _err.message : String(_err),
        });
        this.modal.openError(this.translate.instant('modals.errors.planError'), this.translate.instant('modals.errors.planChangeError'));
      } finally {
        this.isLoading = false;
      }
      return;
    }

    this.isLoading = true;
    try {
      const trialEnds = this.auth.trialEndsAt();
      const trialEndUnix = this.auth.isTrialActive() && trialEnds ? Math.floor(trialEnds.getTime() / 1000) : undefined;

      await this.stripe.startCheckout(
        priceId, 
        `${window.location.origin}/?upgraded=1`, 
        window.location.href,
        mode,
        { trialEnd: mode === 'subscription' ? trialEndUnix : undefined }
      );
    } catch (error) {
      this.analytics.trackError('checkout_start_failed', {
        ...metadata,
        error: error instanceof Error ? error.message : String(error),
      });
      this.modal.openError(this.translate.instant('modals.errors.paymentError'), this.translate.instant('modals.errors.paymentInitError'));
    } finally {
      // Resetăm butoanele chiar dacă fereastra Stripe este închisă fără plată
      this.isLoading = false;
    }
  }
  
  getPricePerMonth(plan: any): number {
    if (plan.id === 'monthly') return plan.price;
    if (plan.id === 'quarterly') return Math.round(plan.price / 3);
    if (plan.id === 'biannual') return Math.round(plan.price / 6);
    if (plan.id === 'annual') return Math.round(plan.price / 12);
    if (plan.id === 'lifetime') return Math.round(plan.price / 24); // ~8 lei/lună pentru 2 ani
    return plan.price;
  }

  private startCountdown(): void {
    this.stopCountdown();
    const endsAt = this.auth.trialEndsAt();
    if (!endsAt) return;

    const update = () => {
      const diffMs = endsAt.getTime() - Date.now();
      if (diffMs <= 0) {
        this.trialCountdown.set(this.translate.instant('upgrade.countdown.expired'));
        this.stopCountdown();
        return;
      }

      const totalSeconds = Math.floor(diffMs / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      const pad = (n: number) => n.toString().padStart(2, '0');
      let dayPart = '';
      if (days > 0) {
        const dayLabel = days === 1 ? this.translate.instant('upgrade.countdown.day') : this.translate.instant('upgrade.countdown.days');
        dayPart = `${days} ${dayLabel} `;
      }
      this.trialCountdown.set(`${dayPart}${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
    };

    update();
    this.countdownTimer = setInterval(update, 1000);
  }

  private stopCountdown(): void {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  private getFunnelMetadata(extra: Record<string, any> = {}): Record<string, any> {
    const query = this.route.snapshot.queryParamMap;

    return {
      source: query.get('source') || 'upgrade',
      from: query.get('from') || this.from || undefined,
      feature: query.get('feature') || undefined,
      requestedTrial: query.get('trial') || undefined,
      requestedPlan: query.get('plan') || undefined,
      affiliateCode: this.affiliateAttribution.getAttribution()?.code || undefined,
      ...extra,
    };
  }

  private getUpgradeRedirectWithPlan(planId: string): string {
    const currentUrl = this.router.url || '/upgrade';

    if (currentUrl.includes('plan=')) {
      return currentUrl;
    }

    const separator = currentUrl.includes('?') ? '&' : '?';
    return `${currentUrl}${separator}plan=${encodeURIComponent(planId)}`;
  }
}
