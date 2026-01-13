import { CanActivateFn, UrlTree } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { SupabaseService } from '../services/supabase.service';

export const authGuard: CanActivateFn = async (route, state): Promise<boolean | UrlTree> => {
  const auth = inject(AuthService);
  const supabaseSvc = inject(SupabaseService);
  // Wait briefly for secure rehydration to complete to avoid flicker
  await supabaseSvc.waitForRehydration(1500);
  const x = auth.requireAuth(state.url);
  console.log(x);
  return auth.requireAuth(state.url);
};
