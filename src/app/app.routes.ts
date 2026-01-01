import { Routes } from '@angular/router';
import { LandingComponent } from './components/landing/landing.component';
import { TimelineComponent } from './components/timeline/timeline.component';
import { MeasurementsComponent } from './components/measurements/measurements.component';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'timeline', component: TimelineComponent },
  { path: 'measurements', component: MeasurementsComponent },
  { path: '**', redirectTo: '' }
];