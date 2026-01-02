import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config/supabase.config';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private client: SupabaseClient;

  constructor() {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      console.warn('Supabase URL or ANON KEY is missing. Please configure supabase.config.ts');
    }
    this.client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  getClient() {
    return this.client;
  }
}
