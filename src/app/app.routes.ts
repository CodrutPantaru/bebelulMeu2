import { Routes } from '@angular/router';
import { LandingComponent } from './components/landing/landing.component';
import { TimelineComponent } from './components/timeline/timeline.component';
import { MeasurementsComponent } from './components/measurements/measurements.component';
import { MedsComponent } from './components/meds/meds.component';
import { DiapersComponent } from './components/diapers/diapers.component';
import { DiversificareComponent } from './components/diversificare/diversificare.component';
import { TeethingComponent } from './components/teething/teething.component';
import { FeedingComponent } from './components/feeding/feeding.component';
import { FormulaComponent } from './components/formula/formula.component';
import { DevelopmentComponent } from './components/development/development.component';
import { SleepingComponent } from './components/sleeping/sleeping.component';
import { TreatmentsComponent } from './components/treatments/treatments.component';
import { LoginComponent } from './components/login/login.component';
import { ForgotPasswordComponent } from './components/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './components/reset-password/reset-password.component';
import { UpgradeComponent } from './components/upgrade/upgrade.component';
import { SettingsComponent } from './components/settings/settings.component';
import { ConfigComponent } from './components/config/config.component';
import { DataBackupComponent } from './components/data-backup/data-backup.component';
import { PrivacyComponent } from './components/privacy/privacy.component';
import { TermsComponent } from './components/terms/terms.component';
import { ChangelogComponent } from './components/changelog/changelog.component';
import { ResourcesComponent } from './components/resources/resources.component';
import { ArticleDetailComponent } from './components/article-detail/article-detail.component';
import { DiaperHistoryComponent } from './components/diaper-history/diaper-history.component';
import { TemperatureComponent } from './components/temperature/temperature.component';
import { MonthlyReportsComponent } from './components/monthly-reports/monthly-reports.component';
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
  { path: 'timeline', component: TimelineComponent }, // Free - vaccination timeline
  { path: 'measurements', component: MeasurementsComponent }, // Free/guest; charts remain PRO
  { path: 'temperature', component: TemperatureComponent }, // Free - temperature tracking
  { path: 'meds', component: MedsComponent }, // Free - medicine cabinet
  { path: 'diapers', component: DiapersComponent }, // Free - global diapers inventory
  { path: 'monthly-reports', component: MonthlyReportsComponent, canActivate: [authGuard] }, // Monthly Reports with PDF export
  { path: 'diversificare', component: DiversificareComponent, canActivate: [authGuard, proGuard] }, // Pro
  { path: 'feeding', component: FeedingComponent, canActivate: [authGuard, proGuard] }, // Pro
  { path: 'formula', component: FormulaComponent }, // Free - global formula inventory
  { path: 'teething', component: TeethingComponent, canActivate: [authGuard, proGuard] }, // Pro
  { path: 'development', component: DevelopmentComponent, canActivate: [authGuard, proGuard] }, // Pro
  { path: 'sleeping', component: SleepingComponent }, // Free - sleep tracking
  { path: 'treatments', component: TreatmentsComponent, canActivate: [authGuard, proGuard] }, // Pro
  { path: '**', redirectTo: '' }
];