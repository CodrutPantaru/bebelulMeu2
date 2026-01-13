import { Component, OnInit, OnDestroy, effect, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { StripeService } from '../../services/stripe.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { PlatformService } from '../../services/platform.service';
import { InAppPurchaseService } from '../../services/in-app-purchase.service';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalService } from '../../services/modal.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-upgrade',
  standalone: true,
  imports: [CommonModule, RouterModule, Header, PageFooterComponent],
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
  private platform = inject(PlatformService);
  private iapService = inject(InAppPurchaseService);
  isNativeApp = this.platform.isNativeApp;
  
  plans = [
    {
      id: 'monthly',
      name: 'Lunar',
      price: 10,
      interval: 'pe lună',
      priceId: environment.stripe.priceIds.monthly,
      googlePlayId: 'bebelulmeu_pro_monthly',
      popular: false,
      savings: null,
      discount: 0
    },
    {
      id: 'quarterly',
      name: '3 Luni',
      price: 28,
      interval: 'la 3 luni',
      priceId: environment.stripe.priceIds.quarterly,
      googlePlayId: 'bebelulmeu_pro_quarterly',
      popular: false,
      savings: '7% economie',
      discount: 7
    },
    {
      id: 'biannual',
      name: '6 Luni',
      price: 53,
      interval: 'la 6 luni',
      priceId: environment.stripe.priceIds.biannual,
      googlePlayId: 'bebelulmeu_pro_biannual',
      popular: false,
      savings: '12% economie',
      discount: 12
    },
    {
      id: 'annual',
      name: 'Anual',
      price: 100,
      interval: 'pe an',
      priceId: environment.stripe.priceIds.annual,
      googlePlayId: 'bebelulmeu_pro_annual',
      popular: true,
      savings: '17% economie',
      discount: 17
    },
    {
      id: 'lifetime',
      name: 'Permanent',
      price: 200,
      interval: 'o dată',
      priceId: environment.stripe.priceIds.lifetime,
      googlePlayId: null,
      popular: false,
      savings: 'Acces pe viață',
      discount: null
    }
  ];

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
      this.router.navigate(['/login'], { queryParams: { redirectTo: '/upgrade', trial: '1' }, replaceUrl: true });
      return;
    }

    if (this.auth.isTrialActive()) {
      return;
    }
    // Prevent starting trial again if user already used it
    if (this.auth.hasUsedTrial()) {
      this.trialError = 'Ai folosit deja trialul gratuit.';
      return;
    }

    this.trialError = '';
    this.startingTrial = true;

    try {
      await this.auth.startTrial(10);
    } catch (error) {
      this.trialError = error instanceof Error ? error.message : 'Nu am putut porni trialul gratuit.';
    } finally {
      this.startingTrial = false;
    }
  }

  async startCheckout(priceId: string, planId: string, planName: string, mode: 'subscription' | 'payment' = 'subscription', googlePlayId?: string | null) {
    if (!this.auth.user()) {
      this.router.navigate(['/login'], { 
        queryParams: { 
          plan: planName, 
          redirectTo: `/upgrade?plan=${planId}` 
        },
        replaceUrl: true
      });
      return;
    }

    // Route to Google Play Billing for native Android apps
    if (this.isNativeApp() && googlePlayId) {
      this.isLoading = true;
      try {
        const success = await this.iapService.purchase(googlePlayId);
        if (success) {
          this.router.navigate(['/'], { queryParams: { upgraded: '1' }, replaceUrl: true });
        }
      } finally {
        this.isLoading = false;
      }
      return;
    }

    // Route to Stripe for web/PWA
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
        this.modal.openError('Eroare plată', 'Eroare la inițierea plății.');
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
        const endLabel = end ? end.toLocaleString('ro-RO', { dateStyle: 'medium', timeStyle: 'short' }) : '';

        if (result?.unchanged) {
          this.toast.info('Planul este deja activ.');
        } else {
          const scheduledMsg = result?.reused
            ? 'Schimbarea de plan era deja programată; am actualizat programarea pentru finalul perioadei curente.'
            : 'Planul va fi schimbat la finalul perioadei curente.';
          const withDate = endLabel ? `${scheduledMsg} Intră în vigoare după ${endLabel}.` : scheduledMsg;
          this.toast.success(withDate);
        }
      } catch (_err) {
        this.modal.openError('Eroare plan', 'Nu am putut programa schimbarea planului.');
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
      this.modal.openError('Eroare plată', 'Eroare la inițierea plății.');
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
        this.trialCountdown.set('expirat');
        this.stopCountdown();
        return;
      }

      const totalSeconds = Math.floor(diffMs / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      const pad = (n: number) => n.toString().padStart(2, '0');
      const dayPart = days > 0 ? `${days} ${days === 1 ? 'zi' : 'zile'} ` : '';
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
}
