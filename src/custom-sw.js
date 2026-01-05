// Custom Service Worker pentru notificări în background
// Acest fișier extinde Angular Service Worker cu funcționalitate de notificări scheduled

// Import Angular Service Worker
importScripts('./ngsw-worker.js');

// Listen for messages from the app
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SCHEDULE_NOTIFICATION') {
    const { title, body, timestamp, tag } = event.data;
    
    // Calculate delay
    const delay = timestamp - Date.now();
    
    if (delay > 0) {
      // Schedule notification
      setTimeout(() => {
        self.registration.showNotification(title, {
          body: body,
          icon: '/icons/icon-192x192.png',
          badge: '/icons/icon-192x192.png',
          tag: tag,
          requireInteraction: false,
          vibrate: [200, 100, 200]
        });
      }, delay);
    }
  }
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  // Open or focus the app
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Check if there's already a window open
      for (const client of clientList) {
        if (client.url.includes(self.registration.scope) && 'focus' in client) {
          return client.focus();
        }
      }
      // If not, open a new window
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});

console.log('🔔 Custom Service Worker loaded with notification scheduling');
