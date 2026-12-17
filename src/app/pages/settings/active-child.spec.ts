import { TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { SupabaseService } from '../../services/supabase.service';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ConfigComponent } from '../config/config.component';
import { LandingComponent } from '../landing/landing.component';
import { SettingsComponent } from './settings.component';
import { StorageService } from '../../services/storage.service';
import { UserScopedStorageService } from '../../services/user-scoped-storage.service';
import { testAppProviders } from '../../testing/test-providers';

describe('Child selection across preferences', () => {
  let storage: StorageService;

  beforeEach(() => {
    const data = new Map<string, string>();
    TestBed.configureTestingModule({
      providers: [
        ...testAppProviders,
        provideHttpClientTesting(),
        { provide: SupabaseService, useValue: { getClient: () => ({ auth: {
          getSession: async () => ({ data: { session: null } }), onAuthStateChange: vi.fn(),
        } }) } },
        provideRouter([
          { path: '', component: LandingComponent },
          { path: 'settings', component: SettingsComponent },
          { path: 'config', component: ConfigComponent },
        ]),
        { provide: UserScopedStorageService, useValue: {
          scope: () => 'guest', getItem: (key: string) => data.get(key) ?? null,
          setItem: (key: string, value: string) => data.set(key, value),
          removeItem: (key: string) => data.delete(key),
        } },
      ],
    });
    storage = TestBed.inject(StorageService);
    TestBed.tick();
  });

  it.each(['/settings', '/config'])('keeps the active child on returning from %s', async path => {
    storage.saveChildren(['A', 'B'].map(id => ({
      id, name: id, birthDate: '2026-01-01', sex: 'male', createdAt: '2026-01-01', lastModified: '2026-01-01',
    })));
    storage.setActiveChild('B');
    const harness = await RouterTestingHarness.create(path);
    expect(storage.activeChildId()).toBe('B');
    storage.reloadFromScopedStorage();
    const landing = await harness.navigateByUrl('/', LandingComponent);
    expect(landing.selectedChild()?.id).toBe('B');
    expect(storage.getActiveChild()?.id).toBe('B');
  });

  it('does not create a selection when there are no children', async () => {
    const harness = await RouterTestingHarness.create('/config');
    await harness.navigateByUrl('/settings', SettingsComponent);
    expect(storage.activeChildId()).toBeNull();
  });
});
