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

    // Starea autentificării
    public isLoggedIn = signal<boolean>(false);
    public syncMode = signal<'sync' | 'override' | null>(null);
    private accessToken = signal<string | null>(null);

    // CONFIGURARE GOOGLE
    private readonly CLIENT_ID = '319311387708-4r6fbfqktsrr9stf3dpo5k1o2kmj8jpi.apps.googleusercontent.com';
    private readonly DRIVE_URL = 'https://www.googleapis.com/drive/v3/files';
    private readonly UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
    private readonly FILE_NAME = 'bebelu_data.json';

    constructor() { }

    /**
     * Inițializează și deschide fereastra de Login Google
     */
    login() {
        const tokenClient = google.accounts.oauth2.initTokenClient({
            client_id: this.CLIENT_ID,
            scope: 'https://www.googleapis.com/auth/drive.appdata',
            callback: (tokenResponse: any) => {
                if (tokenResponse.access_token) {
                    this.accessToken.set(tokenResponse.access_token);
                    this.isLoggedIn.set(true);
                    console.log('Autentificare reușită!');
                }
            },
        });
        tokenClient.requestAccessToken();
    }

    signOut() {

    }

    /**
     * Caută dacă există deja fișierul în folderul securizat al aplicației
     */
    private async getFileId(): Promise<string | null> {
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
}