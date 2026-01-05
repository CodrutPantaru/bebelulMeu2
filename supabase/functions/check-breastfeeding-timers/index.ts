import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.6";

serve(async (req) => {
  try {
    // Create Supabase client with service role
    const supabase = createClient(
      Deno.env.get('PROJECT_URL')!,
      Deno.env.get('SERVICE_ROLE_KEY')!
    );

    // VAPID keys
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');
    // Use https URL instead of mailto for better Apple compatibility
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'https://bebelu.app';

    if (!vapidPublicKey || !vapidPrivateKey) {
      throw new Error('VAPID keys not configured');
    }

    console.log(`📝 Using VAPID subject: ${vapidSubject}`);

    // Get active timers that haven't been notified
    const { data: timers, error: queryError } = await supabase
      .from('breastfeeding_timers')
      .select('*')
      .eq('notification_sent', false);

    if (queryError) {
      console.error('Query error:', queryError);
      throw queryError;
    }

    console.log(`Found ${timers?.length || 0} active timers`);

    if (!timers || timers.length === 0) {
      return new Response(JSON.stringify({ message: 'No timers to process' }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const webpush = await import('npm:web-push@3.6.6');
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

    let sentCount = 0;
    const now = new Date();

    for (const timer of timers) {
      const startTime = new Date(timer.start_time);
      const elapsedMinutes = (now.getTime() - startTime.getTime()) / (1000 * 60);

      // Check if notification interval has passed
      if (elapsedMinutes >= timer.notification_interval_minutes) {
        console.log(`📤 Processing timer ${timer.id}: elapsed=${elapsedMinutes.toFixed(2)}min, interval=${timer.notification_interval_minutes}min`);
        
        try {
          const notificationTag = `timer-${timer.id}-${Date.now()}`;
          const payload = JSON.stringify({
            title: '👶 BebelulMeu',
            body: `⏱️ Timer de alăptare rulează de ${timer.notification_interval_minutes} minute!`,
            icon: '/icons/icon-192x192.png',
            badge: '/icons/icon-192x192.png',
            tag: notificationTag,
            requireInteraction: true,
          });

          console.log(`📧 Sending notification with tag: ${notificationTag}`);
          console.log(`📧 Subscription endpoint: ${timer.subscription.endpoint.substring(0, 50)}...`);
          
          // Send with TTL and topic for better Apple compatibility
          const options = {
            TTL: 60 * 60 * 24, // 24 hours
            vapidDetails: {
              subject: vapidSubject,
              publicKey: vapidPublicKey,
              privateKey: vapidPrivateKey
            }
          };
          
          const result = await webpush.sendNotification(timer.subscription, payload, options);
          console.log(`📧 Web push result:`, result);

          // Mark as sent
          await supabase
            .from('breastfeeding_timers')
            .update({ notification_sent: true })
            .eq('id', timer.id);

          sentCount++;
          console.log(`✅ Sent notification for timer ${timer.id}`);
        } catch (error) {
          console.error(`❌ Failed to send notification for timer ${timer.id}:`, error);
          console.error(`Error details: statusCode=${error.statusCode}, body=${error.body}`);
          
          // If subscription is invalid or expired, delete the timer
          if (error.statusCode === 410 || error.statusCode === 404) {
            await supabase
              .from('breastfeeding_timers')
              .delete()
              .eq('id', timer.id);
            console.log(`🗑️ Deleted expired subscription timer ${timer.id}`);
          }
          // If Apple returns 403 (BadJwtToken), log but don't delete - might be temporary
          else if (error.statusCode === 403) {
            console.warn(`⚠️ Apple APNS authentication error for timer ${timer.id} - subscription may need refresh`);
          }
        }
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        processed: timers.length,
        sent: sentCount 
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
});
