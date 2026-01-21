import { Injectable, inject } from '@angular/core';
import { PlatformConfigService } from './platform-config.service';
import { I18nService } from './i18n.service';
import { TranslateService } from '@ngx-translate/core';

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose: string;
}

interface ManifestScreenshot {
  src: string;
  sizes: string;
  type: string;
  form_factor: string;
}

interface WebManifest {
  name: string;
  short_name: string;
  id: string;
  start_url: string;
  scope: string;
  display: string;
  orientation: string;
  background_color: string;
  theme_color: string;
  description: string;
  categories: string[];
  lang: string;
  dir: string;
  icons: ManifestIcon[];
  screenshots: ManifestScreenshot[];
}

@Injectable({
  providedIn: 'root'
})
export class ManifestService {
  private platformConfig = inject(PlatformConfigService);
  private i18n = inject(I18nService);
  private translate = inject(TranslateService);

  /**
   * Generate manifest based on platform (ad-supported or premium) and language
   */
  getManifest(): WebManifest {
    const lang = this.translate.currentLang || 'ro';
    const isAdSupported = this.platformConfig.isAdSupportedPlatform;
    
    const baseIcons = this.getIconsForPlatform(isAdSupported);
    const baseScreenshots = this.getScreenshotsForPlatform(isAdSupported);
    
    return {
      name: this.getAppName(isAdSupported, lang),
      short_name: this.getShortName(isAdSupported),
      id: '/',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#ffffff',
      theme_color: '#3b82f6',
      description: this.getDescription(isAdSupported, lang),
      categories: ['health', 'medical', 'lifestyle'],
      lang: lang,
      dir: 'ltr',
      icons: baseIcons,
      screenshots: baseScreenshots
    };
  }

  /**
   * Get app name based on platform and language
   */
  private getAppName(isAdSupported: boolean, lang: string): string {
    const descriptions: Record<string, Record<string, string>> = {
      ro: {
        'true': 'Mio Bebe - Monitorizare Dezvoltare Bebe',
        'false': 'Bebelul Meu - Monitorizare Dezvoltare Bebe'
      },
      en: {
        'true': 'Mio Bebe - Baby Development Monitoring',
        'false': 'Bebelul Meu - Baby Development Monitoring'
      },
      it: {
        'true': 'Mio Bebe - Monitoraggio dello Sviluppo del Bambino',
        'false': 'Bebelul Meu - Monitoraggio dello Sviluppo del Bambino'
      },
      es: {
        'true': 'Mio Bebe - Monitoreo del Desarrollo del Bebé',
        'false': 'Bebelul Meu - Monitoreo del Desarrollo del Bebé'
      },
      pt: {
        'true': 'Mio Bebe - Monitoramento do Desenvolvimento do Bebé',
        'false': 'Bebelul Meu - Monitoramento do Desenvolvimento do Bebé'
      },
      pl: {
        'true': 'Mio Bebe - Monitorowanie Rozwoju Dziecka',
        'false': 'Bebelul Meu - Monitorowanie Rozwoju Dziecka'
      },
      de: {
        'true': 'Mio Bebe - Babys Entwicklung Verfolgen',
        'false': 'Bebelul Meu - Babys Entwicklung Verfolgen'
      },
      fr: {
        'true': 'Mio Bebe - Suivi du Développement du Bébé',
        'false': 'Bebelul Meu - Suivi du Développement du Bébé'
      },
      nl: {
        'true': 'Mio Bebe - Babyo ntwikkeling Monitoren',
        'false': 'Bebelul Meu - Babyo ntwikkeling Monitoren'
      }
    };

    return descriptions[lang]?.[String(isAdSupported)] || descriptions['en'][String(isAdSupported)];
  }

  /**
   * Get short app name based on platform
   */
  private getShortName(isAdSupported: boolean): string {
    return isAdSupported ? 'Mio Bebe' : 'Bebelul Meu';
  }

  /**
   * Get description based on platform and language
   */
  private getDescription(isAdSupported: boolean, lang: string): string {
    const descriptions: Record<string, Record<string, string>> = {
      ro: {
        'true': 'Monitorizează dezvoltarea bebelușului: alăptare, biberoane, scutece, medicamente cu notificări automate, măsurători, grafice de creștere. Date offline, sincronizare Google Drive, suport multipli copii.',
        'false': 'Monitorizează dezvoltarea copilului: alăptare, biberoane, scutece, medicamente cu notificări automate, măsurători, grafice de creștere. Date offline, sincronizare Google Drive, suport multipli copii.'
      },
      en: {
        'true': 'Track your baby\'s development: feeding, bottles, diapers, medications with automatic reminders, measurements, growth charts. Offline data, Google Drive sync, multi-child support.',
        'false': 'Track your child\'s development: feeding, bottles, diapers, medications with automatic reminders, measurements, growth charts. Offline data, Google Drive sync, multi-child support.'
      },
      it: {
        'true': 'Monitora lo sviluppo del tuo bambino: allattamento, biberon, pannolini, medicinali con promemoria automatici, misurazioni, grafici di crescita. Dati offline, sincronizzazione Google Drive, supporto multi-bambino.',
        'false': 'Monitora lo sviluppo del tuo bambino: allattamento, biberon, pannolini, medicinali con promemoria automatici, misurazioni, grafici di crescita. Dati offline, sincronizzazione Google Drive, supporto multi-bambino.'
      },
      es: {
        'true': 'Monitorea el desarrollo de tu bebé: lactancia, biberones, pañales, medicamentos con recordatorios automáticos, medidas, gráficos de crecimiento. Datos sin conexión, sincronización con Google Drive, soporte para varios niños.',
        'false': 'Monitorea el desarrollo de tu bebé: lactancia, biberones, pañales, medicamentos con recordatorios automáticos, medidas, gráficos de crecimiento. Datos sin conexión, sincronización con Google Drive, soporte para varios niños.'
      },
      pt: {
        'true': 'Acompanhe o desenvolvimento do seu bebé: amamentação, biberões, fraldas, medicamentos com lembretes automáticos, medições, gráficos de crescimento. Dados offline, sincronização com Google Drive, suporte a vários filhos.',
        'false': 'Acompanhe o desenvolvimento do seu bebé: amamentação, biberões, fraldas, medicamentos com lembretes automáticos, medições, gráficos de crescimento. Dados offline, sincronização com Google Drive, suporte a vários filhos.'
      },
      pl: {
        'true': 'Śledź rozwój swojego dziecka: karmienie piersią, butelki, pieluszki, leki z automatycznymi przypomnieniami, pomiary, wykresy wzrostu. Dane offline, synchronizacja z Google Drive, obsługa wielu dzieci.',
        'false': 'Śledź rozwój swojego dziecka: karmienie piersią, butelki, pieluszki, leki z automatycznymi przypomnieniami, pomiary, wykresy wzrostu. Dane offline, synchronizacja z Google Drive, obsługa wielu dzieci.'
      },
      de: {
        'true': 'Verfolgen Sie die Entwicklung Ihres Babys: Stillen, Flaschen, Windeln, Medikamente mit automatischen Erinnerungen, Messungen, Wachstumskurven. Offline-Daten, Google Drive-Synchronisierung, Unterstützung für mehrere Kinder.',
        'false': 'Verfolgen Sie die Entwicklung Ihres Babys: Stillen, Flaschen, Windeln, Medikamente mit automatischen Erinnerungen, Messungen, Wachstumskurven. Offline-Daten, Google Drive-Synchronisierung, Unterstützung für mehrere Kinder.'
      },
      fr: {
        'true': 'Suivez le développement de votre bébé: allaitement, biberons, couches, médicaments avec rappels automatiques, mesures, courbes de croissance. Données hors ligne, synchronisation Google Drive, support multi-enfant.',
        'false': 'Suivez le développement de votre bébé: allaitement, biberons, couches, médicaments avec rappels automatiques, mesures, courbes de croissance. Données hors ligne, synchronisation Google Drive, support multi-enfant.'
      },
      nl: {
        'true': 'Volg de ontwikkeling van uw baby: borstvoeding, zuigflessen, luiers, medicijnen met automatische herinneringen, metingen, groeigrafics. Offline-gegevens, Google Drive-synchronisatie, ondersteuning voor meerdere kinderen.',
        'false': 'Volg de ontwikkeling van uw baby: borstvoeding, zuigflessen, luiers, medicijnen met automatische herinneringen, metingen, groeigrafics. Offline-gegevens, Google Drive-synchronisatie, ondersteuning voor meerdere kinderen.'
      }
    };

    return descriptions[lang]?.[String(isAdSupported)] || descriptions['en'][String(isAdSupported)];
  }

  /**
   * Get icons based on platform
   */
  private getIconsForPlatform(isAdSupported: boolean): ManifestIcon[] {
    const sizes = ['48x48', '72x72', '96x96', '128x128', '192x192', '384x384', '512x512'];
    
    // Build icon array based on platform
    const icons = sizes.map(size => {
      if (isAdSupported) {
        // Mio Bebe - use mioBebe folder
        return {
          src: `/assets/mioBebe/icon-${size}.png`,
          sizes: size,
          type: 'image/png',
          purpose: 'any'
        };
      } else {
        // Bebelul Meu - use pwaIcons folder with maskable_ prefix
        return {
          src: `/assets/icons/pwaIcons/maskable_icon_${size.split('x')[0]}.png`,
          sizes: size,
          type: 'image/png',
          purpose: 'any'
        };
      }
    });

    // Add maskable icons (required by PWA spec)
    if (isAdSupported) {
      icons.push(
        {
          src: '/assets/mioBebe/icon-192x192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'maskable'
        },
        {
          src: '/assets/mioBebe/icon-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable'
        }
      );
    } else {
      icons.push(
        {
          src: '/assets/icons/pwaIcons/maskable_icon_x192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'maskable'
        },
        {
          src: '/assets/icons/pwaIcons/maskable_icon_x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable'
        }
      );
    }

    return icons;
  }

  /**
   * Get screenshots based on platform
   */
  private getScreenshotsForPlatform(isAdSupported: boolean): ManifestScreenshot[] {
    const screenshotSrc = isAdSupported 
      ? '/assets/mioBebe/miobebe.png'
      : '/assets/icons/pwaIcons/logo bebelul meu.jpg';

    return [
      {
        src: screenshotSrc,
        sizes: '1280x720',
        type: 'image/jpeg',
        form_factor: 'wide'
      },
      {
        src: screenshotSrc,
        sizes: '750x1334',
        type: 'image/jpeg',
        form_factor: 'narrow'
      }
    ];
  }

  /**
   * Update manifest meta tag in document head
   */
  updateManifestLink(lang: string): void {
    if (typeof document === 'undefined') return;

    let link = document.querySelector('link[rel="manifest"]') as HTMLLinkElement;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }

    // Generate manifest and create a data URL with proper UTF-8 encoding
    const manifest = this.getManifest();
    const manifestJson = JSON.stringify(manifest);
    
    // Use proper UTF-8 encoding for international characters
    const utf8Encoded = btoa(unescape(encodeURIComponent(manifestJson)));
    const dataUrl = 'data:application/json;base64,' + utf8Encoded;
    link.href = dataUrl;
  }
}
