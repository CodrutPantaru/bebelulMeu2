import { Injectable, signal, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { SecureStorageService } from './secure-storage.service';

// Declarăm variabila globală google (din scriptul gsi/client adăugat în index.html)
declare var google: any;

@Injectable({
    providedIn: 'root'
})
export class GoogleDriveService {
    private http = inject(HttpClient);
    private secureStorage = inject(SecureStorageService);

    private tokenClient: any = null;
    private refreshTimer: any = null;

    // Starea autentificării
    public isLoggedIn = signal<boolean>(false);
    public reauthNeeded = signal<boolean>(false);
    public syncMode = signal<'sync' | 'override' | null>(null);
    public isLoadingFromDrive = signal<boolean>(false);
    public isUploadingToDrive = signal<boolean>(false);
    public isInitialSync = signal<boolean>(false);
    public initialized = signal<boolean>(false);
    private accessToken = signal<string | null>(null);
    private expiresAt = signal<number | null>(null);
    private cachedFileId = signal<string | null>(null);
    private isLoadingInProgress = false;
    private lastLoadTime = 0;  // Timestamp of last successful load
    private readonly LOAD_CACHE_DURATION = 5 * 60 * 1000;  // 5 minutes

    // CONFIGURARE GOOGLE
    private readonly DRIVE_URL = 'https://www.googleapis.com/drive/v3/files';
    private readonly UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
    private readonly FILE_NAME = 'bebelu_data.json';

    private readonly TOKEN_KEY = 'gdrive_token';

    constructor() {
        this.restoreTokenFromStorage();
    }

    /**
     * Get Google Client ID from environment
     */
    private getGoogleClientId(): string {
        return environment.googleClientId;
    }

    /**
     * Inițializează și deschide fereastra de Login Google
     */
    login() {
        this.ensureTokenClient();

        this.tokenClient.requestAccessToken({
            // Prompt implicit doar la prima autorizare; ulterior silent refresh
            prompt: undefined,
            callback: (tokenResponse: any) => this.handleTokenResponse(tokenResponse)
        });
    }

    signOut() {
        const token = this.accessToken();
        if (token && typeof google !== 'undefined' && google.accounts?.oauth2?.revoke) {
            google.accounts.oauth2.revoke(token, () => {});
        }
        this.clearAuthState();
    }

    /**
     * Caută dacă există deja fișierul în folderul securizat al aplicației
     */
    private async getFileId(): Promise<string | null> {
        // Dacă avem ID în cache, returnează imediat
        const cached = this.cachedFileId();
        if (cached) {
            return cached;
        }

        if (!(await this.ensureToken())) return null;
        const token = this.accessToken();
        const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });

        // Sfat: Nu pune spații în jurul egalului în interiorul ghilimelelor pentru 'q'
        // Folosim encodeURIComponent implicit prin HttpParams
        const query = `name='${this.FILE_NAME}' and trashed=false`;

        const params = new HttpParams()
            .set('q', query)
            .set('spaces', 'appDataFolder')
            .set('fields', 'files(id)');

        try {
            const res: any = await firstValueFrom(this.http.get(this.DRIVE_URL, { headers, params }));
            const fileId = (res.files && res.files.length > 0) ? res.files[0].id : null;
            // Cache the file ID for future requests
            if (fileId) {
                this.cachedFileId.set(fileId);
            }
            return fileId;
        } catch (err: any) {
            // Detectare 401 - token invalid sau expirat
            if (err?.status === 401 || err?.error?.error?.code === 401) {
                this.reauthNeeded.set(true);
                this.clearAuthState(true);
            }
            return null;
        }
    }
    /**
     * Salvează datele (Creează fișier nou sau face Update la cel existent)
     */
    async syncToDrive(data: any) {
        if (!this.isLoggedIn()) return;
        if (!(await this.ensureToken())) return;

        this.isUploadingToDrive.set(true);
        try {
            const fileId = await this.getFileId();
            const headers = new HttpHeaders({ Authorization: `Bearer ${this.accessToken()}` });

            if (fileId) {
                // UPDATE (PATCH)
                try {
                    await firstValueFrom(this.http.patch(`${this.UPLOAD_URL}/${fileId}?uploadType=media`, data, { headers }));
                } catch (err: any) {
                    // Detectare 401 - token invalid
                    if (err?.status === 401 || err?.error?.error?.code === 401) {
                        this.reauthNeeded.set(true);
                        this.clearAuthState(true);
                    }
                }
            } else {
                // CREATE (POST Multipart)
                const metadata = {
                    name: this.FILE_NAME,
                    parents: ['appDataFolder']
                };

                const formData = new FormData();
                formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
                formData.append('file', new Blob([JSON.stringify(data)], { type: 'application/json' }));

                try {
                    await firstValueFrom(this.http.post(`${this.UPLOAD_URL}?uploadType=multipart`, formData, { headers }));
                } catch (err: any) {
                    // Detectare 401 - token invalid
                    if (err?.status === 401 || err?.error?.error?.code === 401) {
                        this.reauthNeeded.set(true);
                        this.clearAuthState(true);
                    }
                }
            }
        } finally {
            // Debounce the upload indicator - keep it visible for at least 500ms
            setTimeout(() => {
                this.isUploadingToDrive.set(false);
            }, 500);
        }
    }

    /**
     * Descarcă datele din Drive (util la prima logare pe un dispozitiv nou)
     * IMPORTANT: Se cache-uiesc datele timp de 5 minute, apoi pot fi reîncărcate
     */
    async loadFromDrive(force: boolean = false): Promise<any | null> {
        // Verifică dacă am încărcat datele în ultimele 5 minute
        const now = Date.now();
        const timeSinceLastLoad = now - this.lastLoadTime;
        
        if (!force && this.lastLoadTime > 0 && timeSinceLastLoad < this.LOAD_CACHE_DURATION) {
            return null;
        }

        // Previne apeluri multiple concurrent
        if (this.isLoadingInProgress) {
            return null;
        }

        this.isLoadingInProgress = true;
        this.isLoadingFromDrive.set(true);
        const startTime = Date.now();
        try {
            if (!(await this.ensureToken())) return null;
            const fileId = await this.getFileId();
            if (!fileId) return null;

            const headers = new HttpHeaders({ Authorization: `Bearer ${this.accessToken()}` });

            // Folosim alt=media pentru a primi conținutul fișierului, nu metadatele
            const data = await firstValueFrom(
                this.http.get(`${this.DRIVE_URL}/${fileId}?alt=media`, { headers })
            );
            this.lastLoadTime = Date.now();  // Update timestamp
            return data;
        } catch (err: any) {
            // Detectare 401 - token invalid sau expirat
            if (err?.status === 401 || err?.error?.error?.code === 401) {
                this.reauthNeeded.set(true);
                this.clearAuthState(true);
                throw new Error('AUTH_EXPIRED');
            }
            return null;
        } finally {
            // Asigură minim 800ms de loading state pentru UX mai bun
            const elapsedTime = Date.now() - startTime;
            const remainingTime = Math.max(0, 800 - elapsedTime);
            setTimeout(() => {
                this.isLoadingFromDrive.set(false);
                this.isLoadingInProgress = false;
            }, remainingTime);
        }
    }

    /**
     * Salvează datele pe Drive - nu descarcă, doar uploadează
     */

    /**
     * Se asigură că avem un token valid
     */
    private async ensureToken(): Promise<boolean> {
        const token = this.accessToken();
        const exp = this.expiresAt();

        if (!token || !exp) return false;

        const now = Date.now();

        // Dacă token-ul e valid, returnăm true
        if (exp > now) return true;

        // Token expirat - marcăm că e nevoie de reautentificare și returnăm false
        this.reauthNeeded.set(true);
        return false;
    }

    private handleTokenResponse(tokenResponse: any, isSilentRefresh: boolean = false) {
        if (tokenResponse?.access_token) {
            const expiresInSec = tokenResponse.expires_in ?? 3600;
            const expAt = Date.now() + expiresInSec * 1000;
            this.accessToken.set(tokenResponse.access_token);
            this.expiresAt.set(expAt);
            this.reauthNeeded.set(false);
            this.persistToken(tokenResponse.access_token, expAt);
            this.scheduleRefresh(expAt);
        } else {
            this.reauthNeeded.set(true);
        }

        if(!isSilentRefresh) {
            this.isLoggedIn.set(!!tokenResponse?.access_token);
        }
    }

    private ensureTokenClient() {
        if (this.tokenClient) return;
        this.tokenClient = google.accounts.oauth2.initTokenClient({
            client_id: this.getGoogleClientId(),
            scope: 'https://www.googleapis.com/auth/drive.appdata',
            callback: (tokenResponse: any) => this.handleTokenResponse(tokenResponse),
        });
    }

    private async silentRefresh(): Promise<boolean> {
        try {
            this.ensureTokenClient();
            await new Promise<void>((resolve, reject) => {
                this.tokenClient.requestAccessToken({
                    prompt: 'none', // Încearcă fără UI
                    callback: (res: any) => {
                        if (res?.access_token) {
                            this.handleTokenResponse(res, true);
                            resolve();
                        } else {
                            // Dacă eșuează, setăm că e nevoie de reautentificare
                            // dar nu ștergem token-ul vechi - îl păstrăm pentru a arăta că user-ul a fost logat
                            this.reauthNeeded.set(true);
                            reject(new Error('Silent refresh failed'));
                        }
                    }
                });
            });
            return true;
        } catch (err) {
            // Nu ștergem starea de autentificare, doar marcăm că e nevoie de reauth
            this.reauthNeeded.set(true);
            console.warn('Silent refresh failed, reauth needed:', err);
            return false;
        }
    }

    private scheduleRefresh(expAtMs: number) {
        if (this.refreshTimer) {
            clearTimeout(this.refreshTimer);
            this.refreshTimer = null;
        }
        const now = Date.now();
        const refreshIn = Math.max(expAtMs - now - 5 * 60 * 1000, 30_000); // cu 5 min înainte, minim 30s
        this.refreshTimer = setTimeout(() => {
            // Nu mai facem silent refresh automat - doar marcăm că e nevoie de reautentificare
            this.reauthNeeded.set(true);
        }, refreshIn);
    }

    private async restoreTokenFromStorage() {
        try {
            const parsed = await this.secureStorage.getItem<{ token: string; exp: number }>(this.TOKEN_KEY);
            if (!parsed) return;
            if (parsed?.token && parsed?.exp) {
                // Acceptăm token-ul chiar dacă a expirat - vom încerca silent refresh când e necesar
                this.accessToken.set(parsed.token);
                this.expiresAt.set(parsed.exp);
                this.isLoggedIn.set(true);
                
                // Dacă token-ul e încă valid, programăm refresh
                if (parsed.exp > Date.now()) {
                    this.reauthNeeded.set(false);
                    this.scheduleRefresh(parsed.exp);
                } else {
                    // Token expirat - marcăm că e nevoie de reautentificare, dar nu forțăm popup
                    this.reauthNeeded.set(true);
                }
            } else {
                this.secureStorage.removeItem(this.TOKEN_KEY);
            }
        } catch (err) {
            console.error('[GoogleDrive] Error restoring token:', err);
            this.secureStorage.removeItem(this.TOKEN_KEY);
        } finally {
            // Mark service ready so UI logic can evaluate stable auth state
            this.initialized.set(true);
        }
    }

    private async persistToken(token: string, exp: number) {
        await this.secureStorage.setItem(this.TOKEN_KEY, { token, exp });
    }

    private clearAuthState(requireReauth: boolean = false) {
        this.accessToken.set(null);
        this.expiresAt.set(null);
        this.isLoggedIn.set(false);
        this.reauthNeeded.set(requireReauth);
        this.cachedFileId.set(null);
        this.isLoadingInProgress = false;
        this.lastLoadTime = 0;  // Reset cache on logout
        this.secureStorage.removeItem(this.TOKEN_KEY);
        if (this.refreshTimer) {
            clearTimeout(this.refreshTimer);
            this.refreshTimer = null;
        }
    }
}