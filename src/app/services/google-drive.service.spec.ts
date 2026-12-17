import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { GoogleDriveService } from './google-drive.service';

describe('GoogleDriveService manual backups', () => {
  let drive: GoogleDriveService;
  let http: HttpTestingController;
  const filesUrl = 'https://www.googleapis.com/drive/v3/files';
  const backup = { children: [{ id: 'a' }] };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    drive = TestBed.inject(GoogleDriveService);
    drive.isLoggedIn.set(true);
    drive['accessToken'].set('test-token');
    drive['expiresAt'].set(Date.now() + 60_000);
  });

  afterEach(() => http.verify());

  function listing() {
    return http.expectOne(request => request.url === filesUrl && request.method === 'GET');
  }

  async function respondWithFiles(...ids: string[]): Promise<void> {
    listing().flush({ files: ids.map(id => ({ id })) });
    // Let the file lookup resolve before checking the subsequent request.
    await Promise.resolve();
  }

  it.each(['signed out', 'expired', 'reauth needed'])('rejects reads and writes when %s', async state => {
    if (state === 'signed out') drive.isLoggedIn.set(false);
    if (state === 'expired') drive['expiresAt'].set(Date.now() - 1);
    if (state === 'reauth needed') drive.reauthNeeded.set(true);
    await expect(drive.syncToDrive(backup)).rejects.toThrow('AUTH_EXPIRED');
    await expect(drive.loadFromDrive(true)).rejects.toThrow('AUTH_EXPIRED');
  });

  it.each([401, 500])('never creates a backup after a failed list (%i)', async status => {
    const upload = drive.syncToDrive(backup);
    listing().flush({}, { status, statusText: 'List failed' });
    await expect(upload).rejects.toBeDefined();
    expect(drive.isUploadingToDrive()).toBe(false);
    expect(drive.reauthNeeded()).toBe(status === 401);
  });

  it('distinguishes a malformed file list from a confirmed empty list', async () => {
    const invalid = drive.syncToDrive(backup);
    listing().flush({});
    await expect(invalid).rejects.toThrow('INVALID_DRIVE_LIST');
    const missing = drive.loadFromDrive(true);
    listing().flush({ files: [] });
    await expect(missing).resolves.toBeNull();
  });

  it.each(['POST', 'PATCH'])('propagates %s failures, including failed token authentication', async method => {
    const upload = drive.syncToDrive(backup);
    await respondWithFiles(...(method === 'POST' ? [] : ['existing']));
    const status = method === 'POST' ? 500 : 401;
    http.expectOne(request => request.method === method).flush({}, { status, statusText: 'Write failed' });
    if (status === 401) {
      await expect(upload).rejects.toThrow('AUTH_EXPIRED');
      expect(drive.isLoggedIn()).toBe(false);
      expect(drive.reauthNeeded()).toBe(true);
    } else {
      await expect(upload).rejects.toMatchObject({ status });
    }
    expect(drive.isUploadingToDrive()).toBe(false);
  });

  it('rejects a failed file read instead of indicating no backup', async () => {
    const read = drive.loadFromDrive(true);
    await respondWithFiles('existing');
    http.expectOne(filesUrl + '/existing?alt=media').flush({}, { status: 500, statusText: 'Read failed' });
    await expect(read).rejects.toMatchObject({ status: 500 });
    expect(drive.isLoadingFromDrive()).toBe(false);
  });

  it('rejects an empty file instead of authorizing a replacement', async () => {
    const read = drive.loadFromDrive(true);
    await respondWithFiles('existing');
    http.expectOne(filesUrl + '/existing?alt=media').flush(null);
    await expect(read).rejects.toThrow('INVALID_DRIVE_BACKUP');
  });

  it('rejects conflicting requests and allows confirmation immediately after a read', async () => {
    const read = drive.loadFromDrive(true);
    await expect(drive.loadFromDrive(true)).rejects.toThrow('DRIVE_BUSY');
    await expect(drive.syncToDrive(backup)).rejects.toThrow('DRIVE_BUSY');
    await respondWithFiles('existing');
    http.expectOne(filesUrl + '/existing?alt=media').flush(backup);
    await expect(read).resolves.toEqual(backup);
    const upload = drive.syncToDrive(backup, true);
    await Promise.resolve();
    http.expectOne(request => request.method === 'PATCH').flush({ id: 'existing' });
    await expect(upload).resolves.toBeUndefined();
    expect(drive.isUploadingToDrive()).toBe(false);
  });

  it('refuses to overwrite a file that appeared after confirming a first backup', async () => {
    const upload = drive.syncToDrive(backup, false);
    listing().flush({ files: [{ id: 'new' }] });
    await expect(upload).rejects.toThrow('DRIVE_BACKUP_CHANGED');
  });
});
