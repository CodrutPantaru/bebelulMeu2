import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { AnalyticsService } from '../../services/analytics.service';
import { GoogleDriveService } from '../../services/google-drive.service';
import { ModalService } from '../../services/modal.service';
import { StorageService } from '../../services/storage.service';
import { ToastService } from '../../services/toast.service';
import { DataBackupComponent } from './data-backup.component';

describe('DataBackupComponent', () => {
  const children = [{ id: 'a' }, { id: 'b' }];
  const backup = { children };
  const drive = {
    isLoggedIn: signal(true), reauthNeeded: signal(false),
    isUploadingToDrive: signal(false), isLoadingFromDrive: signal(false),
    syncToDrive: vi.fn(), login: vi.fn(),
  };
  const storage = {
    children: signal(children), exportAllDataForDrive: vi.fn(),
    loadDriveDataOnly: vi.fn(), loadFromDriveFiltered: vi.fn(),
  };
  const toast = { success: vi.fn(), error: vi.fn() };
  const analytics = { trackCoreAction: vi.fn() };
  let page: DataBackupComponent;

  beforeEach(() => {
    vi.resetAllMocks();
    storage.loadDriveDataOnly.mockResolvedValue(backup);
    storage.exportAllDataForDrive.mockReturnValue(backup);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: GoogleDriveService, useValue: drive },
        { provide: StorageService, useValue: storage },
        { provide: TranslateService, useValue: { instant: (key: string) => key } },
        { provide: ToastService, useValue: toast },
        { provide: ModalService, useValue: {} },
        { provide: AnalyticsService, useValue: analytics },
      ],
    });
    page = TestBed.runInInjectionContext(() => new DataBackupComponent());
  });

  it('blocks both actions after verification errors and lets the user retry', async () => {
    storage.loadDriveDataOnly.mockRejectedValueOnce(new Error('Network failed'));
    await page.openUploadConfirm();
    expect(page.showUploadConfirm()).toBe(false);
    expect(page.lastMessage()).toBe('backup.messages.verifyFailed');
    await page.uploadToDrive();
    expect(drive.syncToDrive).not.toHaveBeenCalled();
    storage.loadDriveDataOnly.mockRejectedValueOnce(new Error('AUTH_EXPIRED'));
    await page.openDownloadConfirm();
    expect(page.showDownloadConfirm()).toBe(false);
    expect(toast.error).toHaveBeenLastCalledWith('backup.messages.sessionExpired');
    await page.downloadFromDrive();
    expect(storage.loadFromDriveFiltered).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    await page.openUploadConfirm();
    expect(page.canUpload()).toBe(true);
  });

  it('requires a selected child and prevents an empty upload or restore', async () => {
    await page.openUploadConfirm();
    for (const child of children) {
      page.toggleLocal(child.id);
      page.toggleDrive(child.id);
    }
    expect(page.canUpload()).toBe(false);
    await page.uploadToDrive();
    expect(drive.syncToDrive).not.toHaveBeenCalled();
    await page.openDownloadConfirm();
    for (const child of children) page.toggleDrive(child.id);
    expect(page.canDownload()).toBe(false);
    await page.downloadFromDrive();
    expect(storage.loadFromDriveFiltered).not.toHaveBeenCalled();
    expect(analytics.trackCoreAction).not.toHaveBeenCalled();
  });

  it.each(['missing', 'changed', 'failed'])('never writes if the second Drive read is %s', async state => {
    await page.openUploadConfirm();
    if (state === 'failed') storage.loadDriveDataOnly.mockRejectedValueOnce(new Error('Network failed'));
    else storage.loadDriveDataOnly.mockResolvedValueOnce(state === 'missing' ? null : { children: [{ id: 'b' }] });
    await page.uploadToDrive();
    expect(page.uploadState()).toBe('error');
    expect(drive.syncToDrive).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(analytics.trackCoreAction).not.toHaveBeenCalled();
  });

  it('reports failed writes and restores in the selected language without success analytics', async () => {
    storage.loadDriveDataOnly.mockResolvedValueOnce(null);
    drive.syncToDrive.mockRejectedValueOnce(new Error('POST failed'));
    await page.openUploadConfirm();
    await page.uploadToDrive();
    expect(drive.syncToDrive).toHaveBeenCalledWith(expect.objectContaining({ children }), false);
    expect(page.uploadState()).toBe('error');
    expect(toast.error).toHaveBeenCalledWith('backup.messages.uploadFailed');
    storage.loadFromDriveFiltered.mockRejectedValueOnce(new Error('Technical error'));
    await page.openDownloadConfirm();
    page.toggleDrive('b');
    await page.downloadFromDrive();
    expect(storage.loadFromDriveFiltered).toHaveBeenCalledWith(['a']);
    expect(page.downloadState()).toBe('error');
    expect(page.lastMessage()).toBe('backup.messages.downloadFailed');
    expect(toast.success).not.toHaveBeenCalled();
    expect(analytics.trackCoreAction).not.toHaveBeenCalled();
    expect(page.fullPageLoading()).toBe(false);
  });

  it('merges shared diaper stock once, filters foods by child and preserves local assignments', async () => {
    const lot = { id: 'lot', childId: 'global', usedBy: ['a', 'b'], stockCount: 3, lastModified: '2026-03-04' };
    const old = { ...lot, stockCount: 7, lastModified: '2026-02-01' };
    const legacy = { id: 'legacy', childId: 'a' };
    const localFood = { id: 'food-a', childId: 'a' };
    const otherFood = { id: 'food-b', childId: 'b' };
    const remoteFood = { id: 'food-remote', childId: 'a' };
    storage.exportAllDataForDrive.mockReturnValue({ children, diapers: [lot, legacy], foods: [localFood, otherFood] });
    storage.loadDriveDataOnly.mockResolvedValue({ children, diapers: [old], foods: [remoteFood, otherFood] });
    await page.openUploadConfirm();
    page.toggleLocal('b');
    page.toggleDrive('b');
    await page.uploadToDrive();
    const payload = drive.syncToDrive.mock.calls[0][0];
    expect(payload.diapers).toEqual([legacy, { ...lot, usedBy: ['a'] }]);
    expect(lot.usedBy).toEqual(['a', 'b']);
    expect(payload.foods).toEqual([remoteFood, localFood]);
    expect(payload.children).toEqual([{ id: 'a' }]);
    expect(page.uploadState()).toBe('success');
    expect(analytics.trackCoreAction).toHaveBeenCalledWith('drive_backup_uploaded', 'backup');
  });

  it('combines local and Drive stock assignments by selected source even when revisions tie', async () => {
    const shared = { id: 'lot', childId: 'global', lastModified: '2026-03-04' };
    const formula = { id: 'milk', lastModified: '2026-03-04' };
    storage.exportAllDataForDrive.mockReturnValue({
      children,
      diapers: [{ ...shared, usedBy: ['a'], stockCount: 6 }],
      formulas: [{ ...formula, usedBy: ['a'] }, { id: 'local-only', usedBy: ['b'] }],
    });
    storage.loadDriveDataOnly.mockResolvedValue({
      children,
      diapers: [{ ...shared, usedBy: ['b'], stockCount: 9 }],
      formulas: [{ ...formula, usedBy: ['b'] }, { id: 'remote-only', usedBy: ['a'] }],
    });
    await page.openUploadConfirm();
    page.toggleLocal('b');
    page.toggleDrive('a');
    await page.uploadToDrive();
    const payload = drive.syncToDrive.mock.calls[0][0];
    expect(payload.diapers).toEqual([{ ...shared, stockCount: 6, usedBy: ['a', 'b'] }]);
    expect(payload.formulas).toEqual([
      { ...formula, usedBy: ['a', 'b'] }, { id: 'remote-only', usedBy: [] }, { id: 'local-only', usedBy: [] },
    ]);
  });

  it('uses the newer profile, prefers local on ties and keeps all recorded vaccinations and dates', async () => {
    const localB = { id: 'b', name: 'Local B', lastModified: '2026-03-04' };
    const driveA = { id: 'a', name: 'Drive A', lastModified: '2026-03-05' };
    const dated = { vaccineId: 'v1', dateAdministered: '2026-01-03' };
    const other = { vaccineId: 'v2', dateAdministered: '2026-02-14' };
    storage.exportAllDataForDrive.mockReturnValue({
      children: [{ ...driveA, name: 'Old A', lastModified: '2026-02-01' }, localB],
      vaccineDoneMap: { a: [{ vaccineId: 'v1', dateAdministered: null }, other, { vaccineId: 'v4', dateAdministered: null }] },
    });
    storage.loadDriveDataOnly.mockResolvedValue({
      children: [driveA, { ...localB, name: 'Drive B' }],
      vaccineDoneMap: { a: [dated, { vaccineId: 'v2', dateAdministered: null }, 'v3'] },
    });
    await page.openUploadConfirm();
    await page.uploadToDrive();
    const payload = drive.syncToDrive.mock.calls[0][0];
    expect(payload.children).toEqual([driveA, localB]);
    expect(payload.vaccineDoneMap.a).toEqual([
      dated, other, { vaccineId: 'v3', dateAdministered: null }, { vaccineId: 'v4', dateAdministered: null },
    ]);
  });

  it('matches milestones and teeth within a child even when devices generated different row IDs', async () => {
    const milestone = { childId: 'a', id: 'm1', milestoneId: 'sit', lastModified: '2026-05-01' };
    const sibling = { ...milestone, childId: 'b', id: 'm2' };
    const tooth = { childId: 'a', id: 't1', toothId: 'incisor', lastModified: '2026-06-02' };
    const legacy = { childId: 'a', id: 't3', lastModified: '2026-05-10' };
    storage.exportAllDataForDrive.mockReturnValue({
      children, developments: [milestone, sibling],
      childTeeth: [{ ...tooth, id: 't2', lastModified: '2026-05-03' }, legacy],
    });
    storage.loadDriveDataOnly.mockResolvedValue({
      children, developments: [{ ...milestone, id: 'm3', lastModified: '2026-02-05' }],
      childTeeth: [tooth, { ...legacy, lastModified: '2026-05-09' }],
    });
    await page.openUploadConfirm();
    await page.uploadToDrive();
    const payload = drive.syncToDrive.mock.calls[0][0];
    expect(payload.developments).toEqual([milestone, sibling]);
    expect(payload.childTeeth).toEqual([tooth, legacy]);
  });
});
