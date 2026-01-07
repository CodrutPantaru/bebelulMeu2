import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth.service';
import { firstValueFrom } from 'rxjs';

/**
 * CSRF Service - Manages CSRF tokens for API requests
 */
@Injectable({
  providedIn: 'root'
})
export class CsrfService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  
  private csrfToken: string | null = null;
  private tokenExpiry: number = 0;

  /**
   * Get current CSRF token or fetch a new one if expired
   */
  async getToken(): Promise<string | null> {
    const now = Date.now();
    
    // Return cached token if still valid (with 5 minute buffer)
    if (this.csrfToken && this.tokenExpiry > now + 5 * 60 * 1000) {
      return this.csrfToken;
    }
    
    // Fetch new token
    const user = this.auth.user();
    if (!user) return null;
    
    try {
      const response = await firstValueFrom(
        this.http.post<{ token: string; expiresAt: number }>(
          '/api/csrf-token',
          {},
          { headers: new HttpHeaders({ 'Content-Type': 'application/json' }) }
        )
      );
      
      this.csrfToken = response.token;
      this.tokenExpiry = response.expiresAt;
      
      return this.csrfToken;
    } catch (error) {
      console.error('Failed to fetch CSRF token:', error);
      return null;
    }
  }

  /**
   * Get headers with CSRF token
   */
  async getHeaders(): Promise<HttpHeaders> {
    const token = await this.getToken();
    let headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    
    if (token) {
      headers = headers.set('X-CSRF-Token', token);
    }
    
    return headers;
  }

  /**
   * Clear cached token
   */
  clearToken(): void {
    this.csrfToken = null;
    this.tokenExpiry = 0;
  }
}
