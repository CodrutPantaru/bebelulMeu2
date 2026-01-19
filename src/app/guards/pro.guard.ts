import { CanActivateFn, UrlTree, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { PlatformConfigService } from '../services/platform-config.service';

// Guards premium routes: requires authenticated + active Pro plan.
// On ad-supported platform (miobebe.com), all features are free.
export const proGuard: CanActivateFn = (_route, state): boolean | UrlTree => {
  const platformConfig = inject(PlatformConfigService);
  
  // On ad-supported platform (miobebe.com), allow access to all PRO features for free
  if (!platformConfig.hasUpgradeFeatures) {
    return true;
  }
  
  // On premium platform (bebelulmeu.ro), require authentication and PRO access
  const auth = inject(AuthService);
  const router = inject(Router);

  // First require authentication; will redirect to login if not logged in.
  const authResult = auth.requireAuth(state.url);
  if (authResult !== true) {
    return authResult;
  }

  // If user has Pro access (paid or trial), allow.
  if (auth.hasProAccess()) return true;

  // Otherwise, send to upgrade page with the original target for later return.
  return router.createUrlTree(['/upgrade'], { queryParams: { from: state.url } });
};
