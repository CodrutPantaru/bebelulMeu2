import { CanActivateFn, UrlTree } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { SupabaseService } from '../services/supabase.service';
import { PlatformConfigService } from '../services/platform-config.service';

export const authGuard: CanActivateFn = async (route, state): Promise<boolean | UrlTree> => {
  const platformConfig = inject(PlatformConfigService);
  
  // If a build ever disables auth features, let it through.
  if (!platformConfig.hasAuthFeatures) {
    return true;
  }
  
  const auth = inject(AuthService);
  const supabaseSvc = inject(SupabaseService);
  // Wait briefly for secure rehydration to complete to avoid flicker
  await supabaseSvc.waitForRehydration(1500);
  return auth.requireAuth(state.url);
};
