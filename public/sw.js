// BebelulMeu Service Worker for Push Notifications
console.log('🔧 Service Worker loaded at', new Date().toISOString());

self.addEventListener('push', (event) => {
  console.log('📥 Push event received!', new Date().toISOString());
  
  if (!event.data) {
    console.warn('⚠️ Push event has no data');
    return;
  }

  try {
    const data = event.data.json();
    console.log('📦 Push data:', data);
    
    const notificationTag = data.tag || `notification-${Date.now()}`;
    const options = {
      body: data.body,
      icon: data.icon || '/icons/icon-192x192.png',
      badge: data.badge || '/icons/icon-192x192.png',
      tag: notificationTag,
      requireInteraction: data.requireInteraction !== undefined ? data.requireInteraction : true,
      vibrate: [200, 100, 200],
      data: {
        dateOfArrival: Date.now(),
        primaryKey: 1,
        url: data.url || '/'
      }
    };

    console.log('🔔 Showing notification with options:', options);

    event.waitUntil(
      self.registration.showNotification(data.title || '👶 BebelulMeu', options)
        .then(() => {
          console.log('✅ Notification shown successfully');
        })
        .catch((error) => {
          console.error('❌ Failed to show notification:', error);
        })
    );
  } catch (error) {
    console.error('❌ Error processing push event:', error);
  }
});

self.addEventListener('notificationclick', (event) => {
  console.log('🖱️ Notification clicked:', event.notification.tag);
  event.notification.close();
  event.waitUntil(
    clients.openWindow('/')
      .then(() => console.log('✅ Window opened'))
      .catch((error) => console.error('❌ Failed to open window:', error))
  );
});

self.addEventListener('install', (event) => {
  console.log('⚙️ Service Worker installing...');
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('✅ Service Worker activated');
  event.waitUntil(clients.claim());
});

// Add push subscription change listener for iOS
self.addEventListener('pushsubscriptionchange', (event) => {
  console.log('🔄 Push subscription changed');
  event.waitUntil(
    // Re-subscribe
    self.registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: event.oldSubscription?.options?.applicationServerKey
    }).then((subscription) => {
      console.log('✅ Re-subscribed:', subscription.endpoint);
      // TODO: Send new subscription to server
    }).catch((error) => {
      console.error('❌ Failed to re-subscribe:', error);
    })
  );
});
