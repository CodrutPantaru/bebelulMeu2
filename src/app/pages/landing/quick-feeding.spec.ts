import { TestBed } from '@angular/core/testing';
import { AnalyticsService } from '../../services/analytics.service';
import { AuthService } from '../../services/auth.service';
import { FeedingService } from '../../services/feeding.service';
import { FormulaService } from '../../services/formula.service';
import { SupabaseService } from '../../services/supabase.service';
import { UserScopedStorageService } from '../../services/user-scoped-storage.service';
import { testAppProviders } from '../../testing/test-providers';
import { LandingComponent } from './landing.component';
import { QuickFeedingModalComponent } from './modals/quick-feeding-modal.component';

describe('Quick feeding', () => {
  let modal: QuickFeedingModalComponent;
  let feedings: FeedingService;
  let formula: FormulaService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LandingComponent],
      providers: [
        ...testAppProviders,
        { provide: SupabaseService, useValue: { getClient: () => ({}) } },
        { provide: AuthService, useValue: { user: () => null, hasProAccess: () => false } },
        { provide: AnalyticsService, useValue: { trackCoreAction: vi.fn() } },
        {
          provide: UserScopedStorageService,
          useValue: { scope: () => 'guest', getItem: () => null, setItem: vi.fn(), removeItem: vi.fn() },
        },
      ],
    }).compileComponents();
    const landing = TestBed.createComponent(LandingComponent).componentInstance;
    modal = TestBed.runInInjectionContext(() => new QuickFeedingModalComponent());
    modal.childId = 'child';
    modal.feed.subscribe(event => landing.saveQuickFeeding(event));
    feedings = TestBed.inject(FeedingService);
    formula = TestBed.inject(FormulaService);
    formula.addFormula({
      brand: 'Test',
      usedBy: [modal.childId],
      numberOfPackages: 1,
      packageGrams: 500,
      doseMl: 5,
      stockCount: 100,
      avgDailyUsage: 0,
      lastRestockDate: new Date().toISOString(),
    });
  });

  afterEach(() => vi.useRealTimers());

  it('uses the selected scoops for the prepared amount and stock, even with a partial feed', () => {
    modal.updateFeedingType('formula');
    modal.updateFeedingPortions(5);
    modal.updateQuickFeedingConsumed(140);
    modal.onFeed();

    expect(feedings.allFeedings()).toHaveLength(1);
    expect(feedings.allFeedings()[0]).toMatchObject({
      type: 'formula',
      childId: 'child',
      preparedPortions: 5,
      preparedVolumeMl: 150,
      volumeMl: 140,
      formulaLotId: formula.allFormula()[0].id,
    });
    expect(formula.allFormula()[0]).toMatchObject({ stockCount: 95, consumedPortions: 5 });
  });

  it('blocks invalid amounts without changing the journal or stock', () => {
    modal.updateFeedingType('formula');
    modal.updateFeedingPortions(5);
    modal.updateQuickFeedingConsumed(140);
    modal.updateFeedingPortions(4);
    expect(modal.canSaveFeeding()).toBe(false);
    modal.onFeed();
    modal.updateQuickFeedingConsumed(-1);
    modal.onFeed();
    expect(feedings.allFeedings()).toHaveLength(0);
    expect(formula.allFormula()[0].stockCount).toBe(100);
  });

  it('defaults an empty consumed amount to the prepared amount and honors the stock toggle', () => {
    modal.updateFeedingType('formula');
    modal.updateFeedingPortions(3);
    modal.consumeFromStock.set(false);
    modal.onFeed();

    expect(feedings.allFeedings()[0]).toMatchObject({ preparedVolumeMl: 90, volumeMl: 90 });
    expect(formula.allFormula()[0].stockCount).toBe(100);
  });

  it('counts elapsed time even if background timer callbacks were suspended', () => {
    vi.useFakeTimers();
    modal.startBreastfeedingTimer();
    vi.setSystemTime(Date.now() + 180_000);
    modal.switchBreastSide('right');
    vi.setSystemTime(Date.now() + 120_000);
    modal.stopBreastfeedingTimer();
    modal.stopBreastfeedingTimer();
    expect(feedings.allFeedings()).toHaveLength(1);
    expect(feedings.allFeedings()[0].notes).toMatch(/: 3:00 \| .*: 2:00$/);
  });

  it('adds every interval on repeated side switches and saves the session once', () => {
    vi.useFakeTimers();
    modal.startBreastfeedingTimer();
    vi.advanceTimersByTime(180_000);
    modal.switchBreastSide('right');
    vi.advanceTimersByTime(240_000);
    modal.switchBreastSide('left');
    vi.advanceTimersByTime(120_000);
    modal.switchBreastSide('right');
    vi.advanceTimersByTime(60_000);
    modal.stopBreastfeedingTimer();

    expect(feedings.allFeedings()).toHaveLength(1);
    expect(feedings.allFeedings()[0].notes).toMatch(/: 5:00 \| .*: 5:00$/);
    expect(formula.allFormula()[0].stockCount).toBe(100);
  });
});
