# Affiliate program

## How attribution works

1. A partner shares `https://bebelulmeu.ro/?ref=PARTNER_CODE`.
2. The Angular app stores the most recent valid-looking referral for 30 days.
3. At checkout, the referral code is sent to `create-checkout`.
4. The Edge Function accepts only an active code from `affiliate_partners` and copies its identifiers into Stripe metadata.
5. `stripe-webhook` records one-time payments and paid subscription invoices in `affiliate_conversions`.
6. `stripe_event_id` is unique, so Stripe retries cannot create duplicate commissions.

Amounts in `affiliate_conversions` use the smallest currency unit. For RON, `1000` means `10.00 RON`.

## Deploy

Apply `supabase/migrations/003_affiliate_program.sql`, then deploy both changed functions:

```powershell
supabase functions deploy create-checkout
supabase functions deploy stripe-webhook --no-verify-jwt
```

The Stripe webhook endpoint must subscribe to:

- `checkout.session.completed`
- `invoice.paid`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `charge.refunded`
- `charge.dispute.created`

## Create a partner

Agree the commission and audience discount before activating the partner. Example only:

```sql
INSERT INTO public.affiliate_partners (
  code,
  display_name,
  contact_email,
  commission_rate,
  stripe_promotion_code_id,
  active
) VALUES (
  'IVANA',
  'Ivana Poku',
  'ivana.poku@mumsjourney.com',
  20.00,
  NULL,
  TRUE
);
```

The resulting referral link is:

```text
https://bebelulmeu.ro/?ref=IVANA
```

`stripe_promotion_code_id` is optional. Set it to a Stripe Promotion Code ID such as `promo_...` to apply that promotion automatically at checkout. If it is empty, Stripe's normal promotion-code field remains available.

## Reporting

Use this query for confirmed revenue and commission totals:

```sql
SELECT
  p.code,
  p.display_name,
  c.currency,
  COUNT(*) AS paid_conversions,
  SUM(c.gross_amount - c.refunded_amount) AS net_amount,
  SUM(c.commission_amount - c.commission_refunded_amount) AS payable_commission
FROM public.affiliate_conversions c
JOIN public.affiliate_partners p ON p.id = c.partner_id
WHERE c.status <> 'disputed'
GROUP BY p.code, p.display_name, c.currency
ORDER BY p.code, c.currency;
```

Only service-role operations can read these tables. A public partner dashboard should use a dedicated authenticated Edge Function rather than exposing the tables directly.
