import { Routes } from '@angular/router';
import { LandingComponent } from './pages/landing/landing.component';
import { TimelineComponent } from './pages/timeline/timeline.component';
import { MeasurementsComponent } from './pages/measurements/measurements.component';
import { MedsComponent } from './pages/meds/meds.component';
import { DiapersComponent } from './pages/diapers/diapers.component';
import { DiversificareComponent } from './pages/diversificare/diversificare.component';
import { TeethingComponent } from './pages/teething/teething.component';
import { FeedingComponent } from './pages/feeding/feeding.component';
import { FormulaComponent } from './pages/formula/formula.component';
import { DevelopmentComponent } from './pages/development/development.component';
import { SleepingComponent } from './pages/sleeping/sleeping.component';
import { TreatmentsComponent } from './pages/treatments/treatments.component';
import { TummyTimeComponent } from './pages/tummy-time/tummy-time.component';
import { LoginComponent } from './pages/login/login.component';
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './pages/reset-password/reset-password.component';
import { UpgradeComponent } from './pages/upgrade/upgrade.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { ConfigComponent } from './pages/config/config.component';
import { DataBackupComponent } from './pages/data-backup/data-backup.component';
import { PrivacyComponent } from './pages/privacy/privacy.component';
import { TermsComponent } from './pages/terms/terms.component';
import { ChangelogComponent } from './pages/changelog/changelog.component';
import { ResourcesComponent } from './pages/resources/resources.component';
import { ArticleDetailComponent } from './pages/article-detail/article-detail.component';
import { DiaperHistoryComponent } from './pages/diaper-history/diaper-history.component';
import { TemperatureComponent } from './pages/temperature/temperature.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { authGuard } from './guards/auth.guard';
import { proGuard } from './guards/pro.guard';
import { platformGuard } from './guards/platform.guard';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'login', component: LoginComponent, canActivate: [platformGuard] },
  { path: 'forgot-password', component: ForgotPasswordComponent, canActivate: [platformGuard] },
  { path: 'reset-password', component: ResetPasswordComponent, canActivate: [platformGuard] },
  { path: 'upgrade', component: UpgradeComponent },
  { path: 'settings', component: SettingsComponent },
  { path: 'config', component: ConfigComponent },
  { path: 'data-backup', component: DataBackupComponent },
  { path: 'privacy', component: PrivacyComponent },
  { path: 'terms', component: TermsComponent },
  { path: 'changelog', component: ChangelogComponent },
  { path: 'resources', component: ResourcesComponent }, // Resources & Articles (SEO)
  { path: 'resources/:slug', component: ArticleDetailComponent }, // Article detail
  { path: 'diaper-history', component: DiaperHistoryComponent }, // Free - Diaper change history with charts
  { path: 'reports', component: ReportsComponent, canActivate: [authGuard, proGuard] }, // Free - Generate PDF reports
  { path: 'timeline', component: TimelineComponent }, // Free - vaccination timeline
  { path: 'measurements', component: MeasurementsComponent }, // Free/guest; charts remain PRO
  { path: 'temperature', component: TemperatureComponent }, // Free - temperature tracking
  { path: 'meds', component: MedsComponent }, // Free - medicine cabinet
  { path: 'diapers', component: DiapersComponent }, // Free - global diapers inventory
  { path: 'diversificare', component: DiversificareComponent, canActivate: [authGuard, proGuard] }, // Pro
  { path: 'feeding', component: FeedingComponent, canActivate: [authGuard, proGuard] }, // Pro
  { path: 'formula', component: FormulaComponent }, // Free - global formula inventory
  { path: 'teething', component: TeethingComponent, canActivate: [authGuard, proGuard] }, // Pro
  { path: 'development', component: DevelopmentComponent, canActivate: [authGuard, proGuard] }, // Pro
  { path: 'sleeping', component: SleepingComponent }, // Free - sleep tracking
  { path: 'tummy-time', component: TummyTimeComponent }, // Free - tummy time tracking
  { path: 'treatments', component: TreatmentsComponent, canActivate: [authGuard, proGuard] }, // Pro
  { path: '**', redirectTo: '' }
];