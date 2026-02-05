import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { AdSenseService } from './app/services/adsense.service';
import { defineCustomElements } from '@ionic/core/loader';

defineCustomElements(window);

bootstrapApplication(AppComponent, appConfig)
  .then(appRef => {
    // Configure Google AdSense for ad-supported platform (miobebe.com)
    const adSenseService = appRef.injector.get(AdSenseService);
    // Replace with your actual AdSense Publisher ID from google.com/adsense
    adSenseService.setAdClient('ca-pub-2750823075008793');
  })
  .catch(err => {
    console.error('Bootstrap error', err);
  });
