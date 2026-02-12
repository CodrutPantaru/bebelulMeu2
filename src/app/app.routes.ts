import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { proGuard } from './guards/pro.guard';
import { platformGuard } from './guards/platform.guard';

export const routes: Routes = [
  // Landing page - keep static (homepage)
  { path: '', loadComponent: () => import('./pages/landing/landing.component').then(m => m.LandingComponent) },
  
  // Auth routes
  { path: 'login', loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent), canActivate: [platformGuard] },
  { path: 'forgot-password', loadComponent: () => import('./pages/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent), canActivate: [platformGuard] },
  { path: 'reset-password', loadComponent: () => import('./pages/reset-password/reset-password.component').then(m => m.ResetPasswordComponent), canActivate: [platformGuard] },
  
  // Settings & Info
  { path: 'upgrade', loadComponent: () => import('./pages/upgrade/upgrade.component').then(m => m.UpgradeComponent) },
  { path: 'settings', loadComponent: () => import('./pages/settings/settings.component').then(m => m.SettingsComponent) },
  { path: 'config', loadComponent: () => import('./pages/config/config.component').then(m => m.ConfigComponent) },
  { path: 'data-backup', loadComponent: () => import('./pages/data-backup/data-backup.component').then(m => m.DataBackupComponent) },
  { path: 'privacy', loadComponent: () => import('./pages/privacy/privacy.component').then(m => m.PrivacyComponent) },
  { path: 'terms', loadComponent: () => import('./pages/terms/terms.component').then(m => m.TermsComponent) },
  { path: 'about', loadComponent: () => import('./pages/about/about.component').then(m => m.AboutComponent) },
  { path: 'contact', loadComponent: () => import('./pages/contact/contact.component').then(m => m.ContactComponent) },
  { path: 'medical-disclaimer', loadComponent: () => import('./pages/medical-disclaimer/medical-disclaimer.component').then(m => m.MedicalDisclaimerComponent) },
  { path: 'changelog', loadComponent: () => import('./pages/changelog/changelog.component').then(m => m.ChangelogComponent) },
  
  // Resources & Articles (SEO)
  { path: 'resources', loadComponent: () => import('./pages/resources/resources.component').then(m => m.ResourcesComponent) },
  { path: 'resources/:slug', loadComponent: () => import('./pages/article-detail/article-detail.component').then(m => m.ArticleDetailComponent) },
  
  // Free tracking tools
  { path: 'timeline', loadComponent: () => import('./pages/timeline/timeline.component').then(m => m.TimelineComponent) },
  { path: 'measurements', loadComponent: () => import('./pages/measurements/measurements.component').then(m => m.MeasurementsComponent) },
  { path: 'temperature', loadComponent: () => import('./pages/temperature/temperature.component').then(m => m.TemperatureComponent) },
  { path: 'diaper-history', loadComponent: () => import('./pages/diaper-history/diaper-history.component').then(m => m.DiaperHistoryComponent) },
  { path: 'sleeping', loadComponent: () => import('./pages/sleeping/sleeping.component').then(m => m.SleepingComponent) },
  
  // Inventory/Info pages
  { path: 'meds', loadComponent: () => import('./pages/meds/meds.component').then(m => m.MedsComponent) },
  { path: 'diapers', loadComponent: () => import('./pages/diapers/diapers.component').then(m => m.DiapersComponent) },
  { path: 'formula', loadComponent: () => import('./pages/formula/formula.component').then(m => m.FormulaComponent) },
  
  // Reports
  { path: 'reports', loadComponent: () => import('./pages/reports/reports.component').then(m => m.ReportsComponent), canActivate: [authGuard, proGuard] },
  
  // PRO features
  { path: 'diversificare', loadComponent: () => import('./pages/diversificare/diversificare.component').then(m => m.DiversificareComponent), canActivate: [authGuard, proGuard] },
  { path: 'feeding', loadComponent: () => import('./pages/feeding/feeding.component').then(m => m.FeedingComponent), canActivate: [authGuard, proGuard] },
  { path: 'teething', loadComponent: () => import('./pages/teething/teething.component').then(m => m.TeethingComponent), canActivate: [authGuard, proGuard] },
  { path: 'development', loadComponent: () => import('./pages/development/development.component').then(m => m.DevelopmentComponent), canActivate: [authGuard, proGuard] },
  { path: 'treatments', loadComponent: () => import('./pages/treatments/treatments.component').then(m => m.TreatmentsComponent), canActivate: [authGuard, proGuard] },
  
  // Catch-all
  { path: '**', redirectTo: '' }
];
