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
  providedIn: 'root',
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
      screenshots: baseScreenshots,
    };
  }

  /**
   * Get app name based on platform and language
   */
  private getAppName(isAdSupported: boolean, lang: string): string {
    const brand = isAdSupported ? 'Mio Bebe' : 'Bebelul Meu';
    const subtitles: Record<string, string> = {
      ro: isAdSupported ? 'Monitorizare dezvoltare bebe' : 'Monitorizare dezvoltare copil',
      en: isAdSupported ? 'Baby development monitoring' : 'Child development monitoring',
      it: 'Monitoraggio dello sviluppo del bambino',
      es: isAdSupported
        ? 'Seguimiento del desarrollo del bebé'
        : 'Seguimiento del desarrollo infantil',
      pt: isAdSupported
        ? 'Monitorização do desenvolvimento do bebé'
        : 'Monitorização do desenvolvimento infantil',
      pl: 'Monitorowanie rozwoju dziecka',
      de: isAdSupported ? 'Überwachung der Babyentwicklung' : 'Überwachung der Kindesentwicklung',
      fr: isAdSupported ? 'Suivi du développement du bébé' : 'Suivi du développement de l’enfant',
      nl: isAdSupported
        ? "Ontwikkelingsmonitoring voor baby's"
        : 'Ontwikkelingsmonitoring voor kinderen',
    };

    return `${brand} - ${subtitles[lang] || subtitles['ro']}`;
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
    const descriptions: Record<string, string> = {
      ro: `Monitorizează dezvoltarea ${
        isAdSupported ? 'bebelușului' : 'copilului'
      }: alăptare, biberoane, scutece, medicamente cu notificări automate, măsurători și grafice de creștere. Date offline, sincronizare Google Drive și suport pentru mai mulți copii.`,
      en: `Track your ${
        isAdSupported ? "baby's" : "child's"
      } development: feeding, bottles, diapers, medication reminders, measurements and growth charts. Offline data, Google Drive sync and multi-child support.`,
      it: 'Monitora lo sviluppo del bambino: allattamento, biberon, pannolini, medicinali con promemoria, misurazioni e grafici di crescita. Dati offline, sincronizzazione Google Drive e supporto multi-bambino.',
      es: 'Monitorea el desarrollo infantil: lactancia, biberones, pañales, medicamentos con recordatorios, medidas y gráficos de crecimiento. Datos sin conexión, sincronización con Google Drive y soporte para varios niños.',
      pt: 'Acompanhe o desenvolvimento infantil: amamentação, biberões, fraldas, medicamentos com lembretes, medições e gráficos de crescimento. Dados offline, sincronização com Google Drive e suporte a vários filhos.',
      pl: 'Śledź rozwój dziecka: karmienie, butelki, pieluszki, leki z przypomnieniami, pomiary i wykresy wzrostu. Dane offline, synchronizacja z Google Drive i obsługa wielu dzieci.',
      de: 'Verfolgen Sie die Entwicklung Ihres Kindes: Stillen, Flaschen, Windeln, Medikamente mit Erinnerungen, Messungen und Wachstumskurven. Offline-Daten, Google Drive-Synchronisierung und Unterstützung für mehrere Kinder.',
      fr: 'Suivez le développement de l’enfant: allaitement, biberons, couches, médicaments avec rappels, mesures et courbes de croissance. Données hors ligne, synchronisation Google Drive et support multi-enfant.',
      nl: 'Volg de ontwikkeling van uw kind: voeding, flessen, luiers, medicatieherinneringen, metingen en groeigrafieken. Offline gegevens, Google Drive-synchronisatie en ondersteuning voor meerdere kinderen.',
    };

    return descriptions[lang] || descriptions['ro'];
  }

  /**
   * Get icons based on platform
   */
  private getIconsForPlatform(isAdSupported: boolean): ManifestIcon[] {
    const sizes = ['48x48', '72x72', '96x96', '128x128', '192x192', '384x384', '512x512'];

    // Build icon array based on platform
    const icons = sizes.map((size) => {
      if (isAdSupported) {
        // Mio Bebe - use mioBebe folder
        return {
          src: `/assets/mioBebe/icon-${size}.png`,
          sizes: size,
          type: 'image/png',
          purpose: 'any',
        };
      } else {
        // Bebelul Meu - use pwaIcons folder with maskable_ prefix
        return {
          src: `/assets/icons/pwaIcons/maskable_icon_${size.split('x')[0]}.png`,
          sizes: size,
          type: 'image/png',
          purpose: 'any',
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
          purpose: 'maskable',
        },
        {
          src: '/assets/mioBebe/icon-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        }
      );
    } else {
      icons.push(
        {
          src: '/assets/icons/pwaIcons/maskable_icon_x192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'maskable',
        },
        {
          src: '/assets/icons/pwaIcons/maskable_icon_x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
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
        form_factor: 'wide',
      },
      {
        src: screenshotSrc,
        sizes: '750x1334',
        type: 'image/jpeg',
        form_factor: 'narrow',
      },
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
