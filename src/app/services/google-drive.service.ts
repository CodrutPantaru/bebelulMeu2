import { Injectable, signal, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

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
    private accessToken = signal<string | null>(null);
    private expiresAt = signal<number | null>(null);

    // CONFIGURARE GOOGLE
    private readonly CLIENT_ID = '319311387708-4r6fbfqktsrr9stf3dpo5k1o2kmj8jpi.apps.googleusercontent.com';
    private readonly DRIVE_URL = 'https://www.googleapis.com/drive/v3/files';
    private readonly UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
    private readonly FILE_NAME = 'bebelu_data.json';

    private readonly TOKEN_KEY = 'gdrive_token';

    constructor() {
        this.restoreTokenFromStorage();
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
            return (res.files && res.files.length > 0) ? res.files[0].id : null;
        } catch (err) {
            console.error('Eroare la căutarea fișierului (Q):', err);
            return null;
        }
    }
    /**
     * Salvează datele (Creează fișier nou sau face Update la cel existent)
     */
    async syncToDrive(data: any) {
        if (!this.isLoggedIn()) return;
        if (!(await this.ensureToken())) return;

        const fileId = await this.getFileId();
        const headers = new HttpHeaders({ Authorization: `Bearer ${this.accessToken()}` });

        if (fileId) {
            // UPDATE (PATCH)
            try {
                await firstValueFrom(this.http.patch(`${this.UPLOAD_URL}/${fileId}?uploadType=media`, data, { headers }));
                console.log('Date actualizate în Google Drive!');
            } catch (err) {
                console.error('Eroare la update:', err);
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
                console.log('Fișier nou creat în Google Drive!');
            } catch (err) {
                console.error('Eroare la creare fișier:', err);
            }
        }
    }

    /**
     * Descarcă datele din Drive (util la prima logare pe un dispozitiv nou)
     */
    async loadFromDrive(): Promise<any | null> {
        if (!(await this.ensureToken())) return null;
        const fileId = await this.getFileId();
        if (!fileId) return null;

        const headers = new HttpHeaders({ Authorization: `Bearer ${this.accessToken()}` });

        try {
            // Folosim alt=media pentru a primi conținutul fișierului, nu metadatele
            const data = await firstValueFrom(
                this.http.get(`${this.DRIVE_URL}/${fileId}?alt=media`, { headers })
            );
            return data;
        } catch (err) {
            console.error('Eroare la descărcarea datelor:', err);
            return null;
        }
    }

    /**
     * Se asigură că avem un token valid; face silent refresh dacă expiră curând
     */
    private async ensureToken(): Promise<boolean> {
        const token = this.accessToken();
        const exp = this.expiresAt();

        if (!token || !exp) return false;

        const now = Date.now();
        const fiveMinutes = 5 * 60 * 1000;

        if (exp - now > fiveMinutes) return true;

        // Încearcă refresh silențios dacă suntem aproape de expirare
        return await this.silentRefresh();
    }

    private handleTokenResponse(tokenResponse: any) {
        if (tokenResponse?.access_token) {
            const expiresInSec = tokenResponse.expires_in ?? 3600;
            const expAt = Date.now() + expiresInSec * 1000;
            this.accessToken.set(tokenResponse.access_token);
            this.expiresAt.set(expAt);
            this.isLoggedIn.set(true);
            this.reauthNeeded.set(false);
            this.persistToken(tokenResponse.access_token, expAt);
            this.scheduleRefresh(expAt);
            console.log('Autentificare reușită!');
        }
    }

    private ensureTokenClient() {
        if (this.tokenClient) return;
        this.tokenClient = google.accounts.oauth2.initTokenClient({
            client_id: this.CLIENT_ID,
            scope: 'https://www.googleapis.com/auth/drive.appdata',
            callback: (tokenResponse: any) => this.handleTokenResponse(tokenResponse),
        });
    }

    private async silentRefresh(): Promise<boolean> {
        try {
            this.ensureTokenClient();
            await new Promise<void>((resolve, reject) => {
                this.tokenClient.requestAccessToken({
                    prompt: '',
                    callback: (res: any) => {
                        if (res?.access_token) {
                            this.handleTokenResponse(res);
                            resolve();
                        } else {
                            reject(new Error('Fără access_token'));
                        }
                    }
                });
            });
            return true;
        } catch (err) {
            console.warn('Silent refresh eșuat:', err);
            this.clearAuthState(true);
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
            this.silentRefresh();
        }, refreshIn);
    }

    private restoreTokenFromStorage() {
        try {
            const raw = localStorage.getItem(this.TOKEN_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw) as { token: string; exp: number };
            if (parsed?.token && parsed?.exp && parsed.exp > Date.now()) {
                this.accessToken.set(parsed.token);
                this.expiresAt.set(parsed.exp);
                this.isLoggedIn.set(true);
                this.reauthNeeded.set(false);
                this.scheduleRefresh(parsed.exp);
            } else {
                localStorage.removeItem(this.TOKEN_KEY);
            }
        } catch {
            localStorage.removeItem(this.TOKEN_KEY);
        }
    }

    private persistToken(token: string, exp: number) {
        localStorage.setItem(this.TOKEN_KEY, JSON.stringify({ token, exp }));
    }

    private clearAuthState(requireReauth: boolean = false) {
        this.accessToken.set(null);
        this.expiresAt.set(null);
        this.isLoggedIn.set(false);
        this.reauthNeeded.set(requireReauth);
        localStorage.removeItem(this.TOKEN_KEY);
        if (this.refreshTimer) {
            clearTimeout(this.refreshTimer);
            this.refreshTimer = null;
        }
    }
}