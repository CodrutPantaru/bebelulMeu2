import { Routes } from '@angular/router';
import { LandingComponent } from './components/landing/landing';
import { TimelineComponent } from './components/timeline/timeline';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'timeline', component: TimelineComponent },
  { path: '**', redirectTo: '' }
];