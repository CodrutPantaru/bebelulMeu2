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
  if (!userId) return new Response("No user id in metadata", { status: 200 });

  try {
    switch (stripeEvent.type) {
      case "checkout.session.completed": {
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
        const sub = stripeEvent.data.object as Stripe.Subscription;
        const isActive = ["active", "trialing", "past_due", "unpaid"].includes(sub.status);
        console.log("Subscription updated, status:", sub.status, "isActive:", isActive);
        await setPlan(userId, isActive ? "pro" : "free", isActive ? "active" : "canceled", sub.customer as string);
        break;
      }
      case "customer.subscription.deleted": {
        console.log("Subscription deleted for user:", userId);
        const sub = stripeEvent.data.object as Stripe.Subscription;
        await setPlan(userId, "free", "canceled", sub.customer as string);
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error("Plan update failed", err);
    return new Response(JSON.stringify({ error: "Plan update failed", details: String(err) }), { status: 500 });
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
