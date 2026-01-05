import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { StripeService } from '../../services/stripe.service';
import { AuthService } from '../../services/auth.service';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalService } from '../../services/modal.service';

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
  
  plans = [
    {
      id: 'monthly',
      name: 'Lunar',
      price: 10,
      interval: 'pe lună',
      priceId: 'price_1Sm9mR6PcxpZDP11WIAEHAjx',
      popular: false,
      savings: null,
      discount: 0
    },
    {
      id: 'quarterly',
      name: '3 Luni',
      price: 28,
      interval: 'la 3 luni',
      priceId: 'price_1Sm9z96PcxpZDP11ALyhpf4G',
      popular: false,
      savings: '7% economie',
      discount: 7
    },
    {
      id: 'biannual',
      name: '6 Luni',
      price: 53,
      interval: 'la 6 luni',
      priceId: 'price_1Sm9o46PcxpZDP11PsLvIzXb',
      popular: false,
      savings: '12% economie',
      discount: 12
    },
    {
      id: 'annual',
      name: 'Anual',
      price: 100,
      interval: 'pe an',
      priceId: 'price_1Sm9zp6PcxpZDP11wP8SMAdB',
      popular: true,
      savings: '17% economie',
      discount: 17
    },
    {
      id: 'lifetime',
      name: 'Permanent',
      price: 200,
      interval: 'o dată',
      priceId: 'price_1Sm9le6PcxpZDP11rcBoWlNv',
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
      console.error('Trial start error:', error);
      this.trialError = error instanceof Error ? error.message : 'Nu am putut porni trialul gratuit.';
    } finally {
      this.startingTrial = false;
    }
  }

  async startCheckout(priceId: string, planId: string, planName: string, mode: 'subscription' | 'payment' = 'subscription') {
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
    
    this.isLoading = true;
    try {
      await this.stripe.startCheckout(
        priceId, 
        `${window.location.origin}/?upgraded=1`, 
        window.location.href,
        mode
      );
    } catch (error) {
      this.isLoading = false;
      console.error('Checkout error:', error);
      this.modal.openError('Eroare plată', 'Eroare la inițierea plății. Te rugăm să încerci din nou.');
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
}
