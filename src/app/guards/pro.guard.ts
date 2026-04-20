import { CanActivateFn, UrlTree, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { PlatformConfigService } from '../services/platform-config.service';

// Guards premium routes: requires authenticated + active Pro plan.
export const proGuard: CanActivateFn = (_route, state): boolean | UrlTree => {
  const platformConfig = inject(PlatformConfigService);
  
  // If a build ever disables upgrade features, allow access directly.
  if (!platformConfig.hasUpgradeFeatures) {
    return true;
  }
  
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
