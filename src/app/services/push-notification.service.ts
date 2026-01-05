import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PushNotificationService {
  private registration: ServiceWorkerRegistration | null = null;
  private subscription: PushSubscription | null = null;

  // VAPID Public Key
  private readonly VAPID_PUBLIC_KEY = 'BPiyd4JzLzcQABo9zZ3WiuovKk2NcFp8keGHGm768r6aK2D9c1U-KAiD4n7xlDBaAiah0ixCOE75wjTbHu2eOgw';

  async initialize(): Promise<void> {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      console.warn('Push notifications not supported');
      return;
    }

    try {
      // Register service worker
      this.registration = await navigator.serviceWorker.register('/sw.js');
      console.log('✅ Service Worker registered:', this.registration);

      // Check for existing subscription
      this.subscription = await this.registration.pushManager.getSubscription();
      
      if (!this.subscription) {
        console.log('No existing subscription, attempting to subscribe...');
        // Auto-subscribe if permission already granted
        if (Notification.permission === 'granted') {
          this.subscription = await this.subscribe();
          console.log('✅ Auto-subscribed to push notifications');
        }
      } else {
        console.log('✅ Existing subscription found:', this.subscription.endpoint);
      }
    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  }

  async subscribe(): Promise<PushSubscription | null> {
    if (!this.registration) {
      await this.initialize();
    }

    if (!this.registration) {
      throw new Error('Service Worker not registered');
    }

    try {
      // Convert VAPID key to Uint8Array
      const applicationServerKey = this.urlBase64ToUint8Array(this.VAPID_PUBLIC_KEY);

      this.subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey as BufferSource
      });

      console.log('Push subscription:', this.subscription);
      return this.subscription;
    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error);
      return null;
    }
  }

  async unsubscribe(): Promise<boolean> {
    if (!this.subscription) {
      return false;
    }

    try {
      await this.subscription.unsubscribe();
      this.subscription = null;
      return true;
    } catch (error) {
      console.error('Failed to unsubscribe:', error);
      return false;
    }
  }

  async scheduleTimerNotification(delayMinutes: number, message: string): Promise<boolean> {
    if (!this.subscription) {
      this.subscription = await this.subscribe();
    }

    if (!this.subscription) {
      throw new Error('Failed to create push subscription');
    }

    try {
      const response = await fetch(`${environment.supabase.url}/functions/v1/send-timer-notification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${environment.supabase.anonKey}`
        },
        body: JSON.stringify({
          subscription: this.subscription.toJSON(),
          delayMinutes,
          message
        })
      });

      if (!response.ok) {
        throw new Error('Failed to schedule notification');
      }

      const result = await response.json();
      console.log('Notification scheduled:', result);
      return true;
    } catch (error) {
      console.error('Failed to schedule notification:', error);
      return false;
    }
  }

  getSubscription(): PushSubscription | null {
    return this.subscription;
  }

  isSubscribed(): boolean {
    return this.subscription !== null;
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
}
