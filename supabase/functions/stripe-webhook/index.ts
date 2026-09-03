// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.6";
import Stripe from "https://esm.sh/stripe@13.5.0?target=deno";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, { apiVersion: "2023-10-16" });

const supabase = createClient(
  Deno.env.get("PROJECT_URL")!,
  Deno.env.get("SERVICE_ROLE_KEY")!
);

async function setPlan(userId: string, plan: "pro" | "free", status: "active" | "inactive" | "canceled" | "lifetime", customerId?: string) {
  const metadata: { plan: string; plan_status: string; stripe_customer_id?: string } = { 
    plan, 
    plan_status: status 
  };
  
  if (customerId) {
    metadata.stripe_customer_id = customerId;
  }
  
  const { error } = await supabase.auth.admin.updateUserById(userId, {
    app_metadata: metadata,
  });
  if (error) throw error;
}

function getUserId(event: Stripe.Event): string | null {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      return (session.metadata?.supabase_uid as string) || null;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      return (sub.metadata?.supabase_uid as string) || null;
    }
    default:
      return null;
  }
}

type AffiliateMetadata = {
  affiliate_partner_id?: string;
  affiliate_code?: string;
  supabase_uid?: string;
};

async function recordAffiliateConversion(event: Stripe.Event): Promise<void> {
  let metadata: AffiliateMetadata = {};
  let userId: string | null = null;
  let grossAmount = 0;
  let currency = "ron";
  let sessionId: string | null = null;
  let invoiceId: string | null = null;
  let subscriptionId: string | null = null;
  let paymentIntentId: string | null = null;
  let conversionType: "one_time_payment" | "subscription_payment" | null = null;

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.mode !== "payment") return;

    metadata = (session.metadata || {}) as AffiliateMetadata;
    userId = metadata.supabase_uid || null;
    grossAmount = session.amount_total || 0;
    currency = session.currency || currency;
    sessionId = session.id;
    paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : null;
    conversionType = "one_time_payment";
  } else if (event.type === "invoice.paid") {
    const invoice = event.data.object as Stripe.Invoice;
    if (!invoice.subscription) return;

    const subscription = await stripe.subscriptions.retrieve(invoice.subscription as string);
    metadata = (subscription.metadata || {}) as AffiliateMetadata;
    userId = metadata.supabase_uid || null;
    grossAmount = invoice.amount_paid || 0;
    currency = invoice.currency || currency;
    invoiceId = invoice.id;
    subscriptionId = subscription.id;
    paymentIntentId = typeof (invoice as any).payment_intent === "string"
      ? (invoice as any).payment_intent
      : null;
    conversionType = "subscription_payment";
  } else {
    return;
  }

  if (!conversionType || !metadata.affiliate_partner_id || !metadata.affiliate_code || grossAmount <= 0) {
    return;
  }

  const { data: partner, error: partnerError } = await supabase
    .from("affiliate_partners")
    .select("id, code, commission_rate, active")
    .eq("id", metadata.affiliate_partner_id)
    .eq("active", true)
    .maybeSingle();

  if (partnerError) throw partnerError;
  if (!partner || partner.code.toUpperCase() !== metadata.affiliate_code.toUpperCase()) return;

  const commissionRate = Number(partner.commission_rate || 0);
  const commissionAmount = Math.round(grossAmount * commissionRate / 100);
  const occurredAt = new Date(event.created * 1000).toISOString();

  const { error } = await supabase.from("affiliate_conversions").upsert({
    partner_id: partner.id,
    affiliate_code: partner.code,
    user_id: userId,
    stripe_event_id: event.id,
    stripe_session_id: sessionId,
    stripe_invoice_id: invoiceId,
    stripe_subscription_id: subscriptionId,
    stripe_payment_intent_id: paymentIntentId,
    conversion_type: conversionType,
    gross_amount: grossAmount,
    currency,
    commission_rate: commissionRate,
    commission_amount: commissionAmount,
    status: "confirmed",
    occurred_at: occurredAt,
  }, { onConflict: "stripe_event_id", ignoreDuplicates: true });

  if (error) throw error;
}

async function reconcileAffiliateConversion(event: Stripe.Event): Promise<void> {
  let paymentIntentId: string | null = null;
  let refundedAmount = 0;
  let paymentAmount = 0;
  let status: "partially_refunded" | "refunded" | "disputed" | null = null;

  if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    paymentIntentId = typeof charge.payment_intent === "string" ? charge.payment_intent : null;
    refundedAmount = charge.amount_refunded || 0;
    paymentAmount = charge.amount || 0;
    status = refundedAmount >= paymentAmount ? "refunded" : "partially_refunded";
  } else if (event.type === "charge.dispute.created") {
    const dispute = event.data.object as Stripe.Dispute;
    const chargeId = typeof dispute.charge === "string" ? dispute.charge : dispute.charge?.id;
    if (!chargeId) return;
    const charge = await stripe.charges.retrieve(chargeId);
    paymentIntentId = typeof charge.payment_intent === "string" ? charge.payment_intent : null;
    status = "disputed";
  } else {
    return;
  }

  if (!paymentIntentId || !status) return;

  const { data: conversion, error: findError } = await supabase
    .from("affiliate_conversions")
    .select("id, gross_amount, commission_amount")
    .eq("stripe_payment_intent_id", paymentIntentId)
    .maybeSingle();

  if (findError) throw findError;
  if (!conversion) return;

  const commissionRefundedAmount = paymentAmount > 0
    ? Math.round(Number(conversion.commission_amount) * refundedAmount / paymentAmount)
    : 0;

  const { error: updateError } = await supabase
    .from("affiliate_conversions")
    .update({
      status,
      refunded_amount: refundedAmount,
      commission_refunded_amount: commissionRefundedAmount,
    })
    .eq("id", conversion.id);

  if (updateError) throw updateError;
}

serve(async (req) => {
  const sig = req.headers.get("stripe-signature");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!sig || !webhookSecret) return new Response("Missing signature", { status: 400 });

  const rawBody = await req.text();

  let stripeEvent: Stripe.Event;
  try {
    stripeEvent = await stripe.webhooks.constructEventAsync(rawBody, sig, webhookSecret);
  } catch (err) {
    console.error("Invalid signature:", err);
    return new Response(`Invalid signature: ${(err as Error).message}`, { status: 400 });
  }

  console.log("Stripe webhook received:", stripeEvent.type);

  const userId = getUserId(stripeEvent);
  console.log("User ID from metadata:", userId);

  try {
    switch (stripeEvent.type) {
      case "checkout.session.completed": {
        if (!userId) break;
        console.log("Setting plan to PRO for user:", userId);
        const session = stripeEvent.data.object as Stripe.Checkout.Session;
        
        // Check if it's a one-time payment (lifetime) or subscription
        if (session.mode === 'payment') {
          // Lifetime purchase
          await setPlan(userId, "pro", "lifetime", session.customer as string);
          console.log("Lifetime plan activated");
        } else {
          // Subscription
          await setPlan(userId, "pro", "active", session.customer as string);
          console.log("Subscription plan activated");
        }
        break;
      }
      case "customer.subscription.updated": {
        if (!userId) break;
        const sub = stripeEvent.data.object as Stripe.Subscription;
        const isActive = ["active", "trialing", "past_due", "unpaid"].includes(sub.status);
        console.log("Subscription updated, status:", sub.status, "isActive:", isActive);
        await setPlan(userId, isActive ? "pro" : "free", isActive ? "active" : "canceled", sub.customer as string);
        break;
      }
      case "customer.subscription.deleted": {
        if (!userId) break;
        console.log("Subscription deleted for user:", userId);
        const sub = stripeEvent.data.object as Stripe.Subscription;
        await setPlan(userId, "free", "canceled", sub.customer as string);
        break;
      }
      default:
        break;
    }

    await recordAffiliateConversion(stripeEvent);
    await reconcileAffiliateConversion(stripeEvent);
  } catch (err) {
    console.error("Stripe webhook processing failed", err);
    return new Response(JSON.stringify({ error: "Webhook processing failed", details: String(err) }), { status: 500 });
  }

  return new Response("ok", { status: 200 });
});

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/stripe-webhook' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"name":"Functions"}'

*/
