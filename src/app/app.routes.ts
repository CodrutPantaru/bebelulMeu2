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

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'timeline', component: TimelineComponent },
  { path: 'measurements', component: MeasurementsComponent },
  { path: 'meds', component: MedsComponent },
  { path: 'diapers', component: DiapersComponent },
  { path: 'diversificare', component: DiversificareComponent },
  { path: 'feeding', component: FeedingComponent },
  { path: 'formula', component: FormulaComponent },
  { path: 'teething', component: TeethingComponent },
  { path: '**', redirectTo: '' }
];