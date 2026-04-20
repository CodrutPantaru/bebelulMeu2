import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { PlatformConfigService } from '../services/platform-config.service';

/**
 * Platform Guard
 * Prevents access to auth routes only when auth is disabled for a build.
 */
export const platformGuard: CanActivateFn = (_route, _state) => {
  const platformConfig = inject(PlatformConfigService);
  const router = inject(Router);

  if (!platformConfig.hasAuthFeatures) {
    router.navigate(['/']);
    return false;
  }

  return true;
};
