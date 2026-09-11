import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { proGuard } from './guards/pro.guard';
import { platformGuard } from './guards/platform.guard';

export const routes: Routes = [
  // Landing page - keep static (homepage)
  {
    path: '',
    loadComponent: () =>
      import('./pages/landing/landing.component').then((m) => m.LandingComponent),
  },

  // Auth routes
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent),
    canActivate: [platformGuard],
    data: { seo: { title: 'Autentificare - Bebelul Meu', noindex: true } },
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./pages/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent
      ),
    canActivate: [platformGuard],
    data: { seo: { title: 'Recuperare parola - Bebelul Meu', noindex: true } },
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./pages/reset-password/reset-password.component').then(
        (m) => m.ResetPasswordComponent
      ),
    canActivate: [platformGuard],
    data: { seo: { title: 'Resetare parola - Bebelul Meu', noindex: true } },
  },

  // Settings & Info
  {
    path: 'upgrade',
    loadComponent: () =>
      import('./pages/upgrade/upgrade.component').then((m) => m.UpgradeComponent),
    data: { seo: { title: 'Upgrade Pro - Bebelul Meu', noindex: true } },
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./pages/settings/settings.component').then((m) => m.SettingsComponent),
    data: { seo: { title: 'Setari - Bebelul Meu', noindex: true } },
  },
  {
    path: 'config',
    loadComponent: () => import('./pages/config/config.component').then((m) => m.ConfigComponent),
    data: { seo: { title: 'Configurare - Bebelul Meu', noindex: true } },
  },
  {
    path: 'data-backup',
    loadComponent: () =>
      import('./pages/data-backup/data-backup.component').then((m) => m.DataBackupComponent),
    data: { seo: { title: 'Backup date - Bebelul Meu', noindex: true } },
  },
  {
    path: 'privacy',
    loadComponent: () =>
      import('./pages/privacy/privacy.component').then((m) => m.PrivacyComponent),
    data: {
      seo: {
        title: 'Politica de confidentialitate - Bebelul Meu',
        description:
          'Afla cum sunt colectate, stocate si protejate datele din aplicatia Bebelul Meu.',
        keywords: 'politica de confidentialitate, GDPR, protectia datelor, Bebelul Meu',
        type: 'article',
        noindex: true,
      },
    },
  },
  {
    path: 'terms',
    loadComponent: () => import('./pages/terms/terms.component').then((m) => m.TermsComponent),
    data: {
      seo: {
        title: 'Termeni si conditii - Bebelul Meu',
        description: 'Citeste termenii si conditiile de utilizare pentru aplicatia Bebelul Meu.',
        keywords: 'termeni si conditii, utilizare aplicatie, Bebelul Meu',
        type: 'article',
        noindex: true,
      },
    },
  },
  {
    path: 'about',
    loadComponent: () => import('./pages/about/about.component').then((m) => m.AboutComponent),
    data: {
      seo: {
        title: 'Despre Bebelul Meu',
        description:
          'Afla ce face aplicatia Bebelul Meu si cum ii ajuta pe parinti sa urmareasca dezvoltarea copilului.',
        keywords: 'despre bebelul meu, aplicatie pentru parinti, tracker bebe',
        type: 'website',
      },
    },
  },
  {
    path: 'contact',
    loadComponent: () =>
      import('./pages/contact/contact.component').then((m) => m.ContactComponent),
    data: {
      seo: {
        title: 'Contact - Bebelul Meu',
        description: 'Ia legatura cu echipa Bebelul Meu pentru suport, colaborari sau intrebari.',
        keywords: 'contact bebelul meu, suport aplicatie, contact parinti',
        type: 'website',
      },
    },
  },
  {
    path: 'medical-disclaimer',
    loadComponent: () =>
      import('./pages/medical-disclaimer/medical-disclaimer.component').then(
        (m) => m.MedicalDisclaimerComponent
      ),
    data: {
      seo: {
        title: 'Disclaimer medical - Bebelul Meu',
        description:
          'Informatiile din Bebelul Meu au scop informativ si nu inlocuiesc sfatul medical profesionist.',
        keywords: 'disclaimer medical, informatii medicale, bebelul meu',
        type: 'article',
      },
    },
  },
  {
    path: 'politica-editoriala',
    loadComponent: () =>
      import('./pages/editorial-policy/editorial-policy.component').then(
        (m) => m.EditorialPolicyComponent
      ),
    data: {
      seo: {
        title: 'Politica editoriala - Bebelul Meu',
        description:
          'Afla cum sunt scrise, revizuite si actualizate articolele educationale si medicale din Bebelul Meu.',
        keywords: 'politica editoriala, surse medicale, revizuire continut, bebelul meu',
        type: 'article',
      },
    },
  },
  {
    path: 'changelog',
    loadComponent: () =>
      import('./pages/changelog/changelog.component').then((m) => m.ChangelogComponent),
    data: {
      seo: {
        title: 'Actualizari aplicatie - Bebelul Meu',
        description: 'Vezi cele mai noi actualizari si imbunatatiri aduse aplicatiei Bebelul Meu.',
        keywords: 'actualizari aplicatie, changelog, Bebelul Meu',
        type: 'article',
        noindex: true,
      },
    },
  },

  // Resources & Articles (SEO)
  {
    path: 'resources',
    loadComponent: () =>
      import('./pages/resources/resources.component').then((m) => m.ResourcesComponent),
  },
  {
    path: 'resources/topic/:topic',
    loadComponent: () =>
      import('./pages/resource-topic/resource-topic.component').then(
        (m) => m.ResourceTopicComponent
      ),
  },
  {
    path: 'resources/:slug',
    loadComponent: () =>
      import('./pages/article-detail/article-detail.component').then(
        (m) => m.ArticleDetailComponent
      ),
  },
  { path: 'h/:topic', redirectTo: 'resources/topic/:topic/', pathMatch: 'full' },

  // Free tracking tools
  {
    path: 'timeline',
    loadComponent: () =>
      import('./pages/timeline/timeline.component').then((m) => m.TimelineComponent),
    data: { seo: { title: 'Timeline - Bebelul Meu', noindex: true } },
  },
  {
    path: 'measurements',
    loadComponent: () =>
      import('./pages/measurements/measurements.component').then((m) => m.MeasurementsComponent),
    data: { seo: { title: 'Masurari - Bebelul Meu', noindex: true } },
  },
  {
    path: 'temperature',
    loadComponent: () =>
      import('./pages/temperature/temperature.component').then((m) => m.TemperatureComponent),
    data: { seo: { title: 'Temperatura - Bebelul Meu', noindex: true } },
  },
  {
    path: 'diaper-history',
    loadComponent: () =>
      import('./pages/diaper-history/diaper-history.component').then(
        (m) => m.DiaperHistoryComponent
      ),
    data: { seo: { title: 'Istoric scutece - Bebelul Meu', noindex: true } },
  },
  {
    path: 'sleeping',
    loadComponent: () =>
      import('./pages/sleeping/sleeping.component').then((m) => m.SleepingComponent),
    data: { seo: { title: 'Somn - Bebelul Meu', noindex: true } },
  },
  {
    path: 'care/:section',
    loadComponent: () =>
      import('./pages/care-hub/care-hub.component').then((m) => m.CareHubComponent),
    data: { seo: { title: 'Coordonarea ingrijirii - Bebelul Meu', noindex: true } },
  },

  // Inventory/Info pages
  {
    path: 'meds',
    loadComponent: () => import('./pages/meds/meds.component').then((m) => m.MedsComponent),
    data: { seo: { title: 'Medicamente - Bebelul Meu', noindex: true } },
  },
  {
    path: 'diapers',
    loadComponent: () =>
      import('./pages/diapers/diapers.component').then((m) => m.DiapersComponent),
    data: { seo: { title: 'Scutece - Bebelul Meu', noindex: true } },
  },
  {
    path: 'formula',
    loadComponent: () =>
      import('./pages/formula/formula.component').then((m) => m.FormulaComponent),
    data: { seo: { title: 'Formula - Bebelul Meu', noindex: true } },
  },

  // Reports
  {
    path: 'reports',
    loadComponent: () =>
      import('./pages/reports/reports.component').then((m) => m.ReportsComponent),
    canActivate: [authGuard, proGuard],
    data: { seo: { title: 'Rapoarte - Bebelul Meu', noindex: true } },
  },

  // PRO features
  {
    path: 'diversificare',
    loadComponent: () =>
      import('./pages/diversificare/diversificare.component').then((m) => m.DiversificareComponent),
    canActivate: [authGuard, proGuard],
    data: { seo: { title: 'Diversificare - Bebelul Meu', noindex: true } },
  },
  {
    path: 'feeding',
    loadComponent: () =>
      import('./pages/feeding/feeding.component').then((m) => m.FeedingComponent),
    canActivate: [authGuard, proGuard],
    data: { seo: { title: 'Hrana - Bebelul Meu', noindex: true } },
  },
  {
    path: 'teething',
    loadComponent: () =>
      import('./pages/teething/teething.component').then((m) => m.TeethingComponent),
    canActivate: [authGuard, proGuard],
    data: { seo: { title: 'Dentitie - Bebelul Meu', noindex: true } },
  },
  {
    path: 'development',
    loadComponent: () =>
      import('./pages/development/development.component').then((m) => m.DevelopmentComponent),
    canActivate: [authGuard, proGuard],
    data: { seo: { title: 'Dezvoltare - Bebelul Meu', noindex: true } },
  },
  {
    path: 'treatments',
    loadComponent: () =>
      import('./pages/treatments/treatments.component').then((m) => m.TreatmentsComponent),
    canActivate: [authGuard, proGuard],
    data: { seo: { title: 'Tratamente - Bebelul Meu', noindex: true } },
  },

  // Catch-all
  { path: '**', redirectTo: '' },
];
