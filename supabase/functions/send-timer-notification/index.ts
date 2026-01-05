import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

interface NotificationRequest {
  subscription: PushSubscription;
  delayMinutes: number;
  message: string;
}

serve(async (req) => {
  // CORS headers
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  try {
    const { subscription, delayMinutes, message }: NotificationRequest = await req.json();

    // VAPID keys from environment
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:admin@bebelu.app';

    if (!vapidPublicKey || !vapidPrivateKey) {
      throw new Error('VAPID keys not configured');
    }

    // Schedule notification
    const delayMs = delayMinutes * 60 * 1000;
    
    // For immediate testing, use a Promise
    const sendNotification = async () => {
      await new Promise(resolve => setTimeout(resolve, delayMs));
      
      // Web Push notification payload
      const payload = JSON.stringify({
        title: '👶 BebelulMeu',
        body: message,
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-192x192.png',
        tag: `timer-${Date.now()}`,
        requireInteraction: false,
      });

      // Use web-push library
      const webpush = await import('npm:web-push@3.6.6');
      webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

      await webpush.sendNotification(subscription, payload);
    };

    // Don't await - let it run in background
    sendNotification().catch(console.error);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Notification scheduled for ${delayMinutes} minutes` 
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }
});
