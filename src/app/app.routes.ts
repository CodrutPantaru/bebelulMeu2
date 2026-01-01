import { Routes } from '@angular/router';
import { LandingComponent } from './components/landing/landing.component';
import { TimelineComponent } from './components/timeline/timeline.component';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'timeline', component: TimelineComponent },
  { path: '**', redirectTo: '' }
];