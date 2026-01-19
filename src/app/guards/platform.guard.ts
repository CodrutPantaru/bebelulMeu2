import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { PlatformConfigService } from '../services/platform-config.service';

/**
 * Platform Guard
 * Prevents access to auth routes (login/register/forgot-password) on miobebe.com
 * These routes should only be accessible on bebelulmeu.ro (premium platform)
 */
export const platformGuard: CanActivateFn = (_route, _state) => {
  const platformConfig = inject(PlatformConfigService);
  const router = inject(Router);

  // If on ad-supported platform (miobebe.com), deny access to auth routes
  if (platformConfig.isAdSupportedPlatform) {
    // Redirect to home page
    router.navigate(['/']);
    return false;
  }

  // If on premium platform (bebelulmeu.ro), allow access
  return true;
};
