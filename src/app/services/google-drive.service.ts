import { Injectable, signal, inject, WritableSignal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type { Backup } from './drive-restore';

// Declarăm variabila globală google (din scriptul gsi/client adăugat în index.html)
declare var google: any;

@Injectable({
    providedIn: 'root'
})
export class GoogleDriveService {
    private http = inject(HttpClient);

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

    // CONFIGURARE GOOGLE
    private readonly DRIVE_URL = 'https://www.googleapis.com/drive/v3/files';
    private readonly UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
    private readonly FILE_NAME = 'bebelu_data.json';


    constructor() {
        // Without token persistence, we consider the service ready immediately
        this.initialized.set(true);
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

    // Doar o listare validă fără rezultate înseamnă că putem crea un backup nou.
    private async getFileId(headers: HttpHeaders, force: boolean): Promise<string | null> {
        const cached = this.cachedFileId();
        if (!force && cached) return cached;

        const params = new HttpParams()
            .set('q', `name='${this.FILE_NAME}' and trashed=false`)
            .set('spaces', 'appDataFolder')
            .set('fields', 'files(id)');
        const result = await firstValueFrom(
            this.http.get<{ files: { id: string }[] }>(this.DRIVE_URL, { headers, params })
        );
        if (!Array.isArray(result?.files)) throw new Error('INVALID_DRIVE_LIST');
        if (result.files.length === 0) return null;
        const id = result.files[0]?.id;
        if (typeof id !== 'string' || !id) throw new Error('INVALID_DRIVE_LIST');
        return id;
    }

    private async withDriveFile<T>(
        busy: WritableSignal<boolean>,
        force: boolean,
        run: (fileId: string | null, headers: HttpHeaders) => Promise<T>
    ): Promise<T> {
        if (this.isLoadingFromDrive() || this.isUploadingToDrive()) throw new Error('DRIVE_BUSY');
        const token = this.accessToken();
        if (!this.isLoggedIn() || this.reauthNeeded() || !token || (this.expiresAt() ?? 0) <= Date.now()) {
            this.reauthNeeded.set(true);
            throw new Error('AUTH_EXPIRED');
        }

        busy.set(true);
        try {
            const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
            const fileId = await this.getFileId(headers, force);
            if (token !== this.accessToken() || this.reauthNeeded()) throw new Error('AUTH_EXPIRED');
            this.cachedFileId.set(fileId);
            const result = await run(fileId, headers);
            if (token !== this.accessToken()) throw new Error('AUTH_EXPIRED');
            return result;
        } catch (error) {
            this.cachedFileId.set(null);
            if (error instanceof HttpErrorResponse && (error.status === 401 || error.error?.error?.code === 401)) {
                if (token === this.accessToken()) this.clearAuthState(true);
                throw new Error('AUTH_EXPIRED');
            }
            throw error;
        } finally {
            busy.set(false);
        }
    }

    async syncToDrive(data: unknown, expectedExisting?: boolean): Promise<void> {
        return this.withDriveFile(this.isUploadingToDrive, false, async (fileId, headers) => {
            if (expectedExisting !== undefined && expectedExisting !== !!fileId) {
                throw new Error('DRIVE_BACKUP_CHANGED');
            }
            if (fileId) {
                await firstValueFrom(this.http.patch(`${this.UPLOAD_URL}/${fileId}?uploadType=media`, data, { headers }));
                return;
            }

            const metadata = { name: this.FILE_NAME, parents: ['appDataFolder'] };
            const formData = new FormData();
            formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
            formData.append('file', new Blob([JSON.stringify(data)], { type: 'application/json' }));
            await firstValueFrom(this.http.post(`${this.UPLOAD_URL}?uploadType=multipart`, formData, { headers }));
        });
    }

    async loadFromDrive(force = false): Promise<Partial<Backup> | null> {
        return this.withDriveFile(this.isLoadingFromDrive, force, async (fileId, headers) => {
            if (!fileId) return null;
            const data = await firstValueFrom(
                this.http.get<Partial<Backup>>(`${this.DRIVE_URL}/${fileId}?alt=media`, { headers })
            );
            if (!Array.isArray(data?.children)
                || data.children.some(child => typeof child?.id !== 'string' || !child.id.trim())
                || new Set(data.children.map(child => child.id)).size !== data.children.length) {
                throw new Error('INVALID_DRIVE_BACKUP');
            }
            return data;
        });
    }

    private handleTokenResponse(tokenResponse: any, isSilentRefresh: boolean = false) {
        if (tokenResponse?.access_token) {
            const expiresInSec = tokenResponse.expires_in ?? 3600;
            const expAt = Date.now() + expiresInSec * 1000;
            this.cachedFileId.set(null);
            this.accessToken.set(tokenResponse.access_token);
            this.expiresAt.set(expAt);
            this.reauthNeeded.set(false);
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

    private clearAuthState(requireReauth: boolean = false) {
        this.accessToken.set(null);
        this.expiresAt.set(null);
        this.isLoggedIn.set(false);
        this.reauthNeeded.set(requireReauth);
        this.cachedFileId.set(null);
        if (this.refreshTimer) {
            clearTimeout(this.refreshTimer);
            this.refreshTimer = null;
        }
    }
}
