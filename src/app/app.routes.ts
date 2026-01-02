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
import { LoginComponent } from './components/login/login.component';
import { UpgradeComponent } from './components/upgrade/upgrade.component';
import { authGuard } from './guards/auth.guard';
import { proGuard } from './guards/pro.guard';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'login', component: LoginComponent },
  { path: 'upgrade', component: UpgradeComponent },
  { path: 'timeline', component: TimelineComponent, canActivate: [authGuard] },
  { path: 'measurements', component: MeasurementsComponent, canActivate: [authGuard, proGuard] },
  { path: 'meds', component: MedsComponent, canActivate: [authGuard, proGuard] },
  { path: 'diapers', component: DiapersComponent, canActivate: [authGuard] },
  { path: 'diversificare', component: DiversificareComponent, canActivate: [authGuard, proGuard] },
  { path: 'feeding', component: FeedingComponent, canActivate: [authGuard, proGuard] },
  { path: 'formula', component: FormulaComponent, canActivate: [authGuard] },
  { path: 'teething', component: TeethingComponent, canActivate: [authGuard, proGuard] },
  { path: '**', redirectTo: '' }
];