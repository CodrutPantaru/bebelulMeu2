import { test, devices, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

// Configuration
const BASE_URL = process.env.BASE_URL || 'http://localhost:4200';
const TEST_EMAIL = 'demo@bebelu.com';
const TEST_PASSWORD = 'DemoPassword123!';
const DEMO_CHILD_NAME = 'Luca';
const DEMO_CHILD_BIRTHDATE = '2023-06-15';
const OUTPUT_DIR = 'e2e/videos';

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

test.describe('Bebelul Meu - Professional Demo Videos', () => {
  // ============================================
  // HELPER FUNCTIONS
  // ============================================
  
  async function login(page: any) {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    
    // Type email with natural speed
    await page.locator('input[type="email"]').click();
    await page.locator('input[type="email"]').fill(TEST_EMAIL);
    await page.waitForTimeout(800);

    // Type password
    await page.locator('input[type="password"]').click();
    await page.locator('input[type="password"]').fill(TEST_PASSWORD);
    await page.waitForTimeout(800);

    // Click submit
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`);
    await page.waitForTimeout(2500);
  }

  async function ensureChildExists(page: any) {
    // Try to find existing child card
    const childCards = page.locator('[role="button"]').filter({ hasText: /👦|👧/ });
    const childCount = await childCards.count();
    
    if (childCount === 0) {
      console.log('Adding test child...');
      
      // Find and click add child button
      const emptyState = page.locator('text=Bine ai venit').first();
      if (await emptyState.isVisible()) {
        // Click "Începe acum" button in empty state
        await page.click('button:has-text("Începe acum")');
      } else {
        // Click add button in header
        const addBtn = page.locator('button[aria-label="Adaugă copil"]').first();
        await addBtn.click();
      }
      
      await page.waitForTimeout(800);

      // Fill child name
      const nameInput = page.locator('input[placeholder*="Luca"]').first();
      await nameInput.fill(DEMO_CHILD_NAME);
      await page.waitForTimeout(500);

      // Select gender - Male (use filter without emoji)
      await page.locator('button').filter({ hasText: 'Băiat' }).first().click();
      await page.waitForTimeout(500);

      // Set birthdate
      const dateInput = page.locator('input[type="date"]');
      await dateInput.fill(DEMO_CHILD_BIRTHDATE);
      await page.waitForTimeout(500);

      // Save
      await page.locator('button').filter({ hasText: 'Salvează' }).first().click();
      await page.waitForTimeout(2000);
    }
  }

  async function selectChild(page: any) {
    // Click on first child card
    const childCard = page.locator('[role="button"]').filter({ hasText: /👦|👧/ }).first();
    await childCard.click();
    await page.waitForTimeout(1200);
  }

  async function closeDrawer(page: any) {
    // Click close button or overlay to close drawer
    const closeBtn = page.locator('button').filter({ hasText: '✕' }).last();
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
    } else {
      // Click overlay
      await page.click('.drawer-overlay');
    }
    await page.waitForTimeout(1000);
  }

  async function returnToLanding(page: any) {
    // Click back button or navigate home
    await page.goto(`${BASE_URL}/`);
    await page.waitForTimeout(1500);
  }

  // ============================================
  // 1. LOGIN & SETUP
  // ============================================
  test('1-login-and-onboarding', async ({ page }) => {
    console.log('Recording: Login & Onboarding');

    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    // Fill login form
    await page.locator('input[type="email"]').click();
    await page.locator('input[type="email"]').fill(TEST_EMAIL);
    await page.waitForTimeout(800);

    await page.locator('input[type="password"]').click();
    await page.locator('input[type="password"]').fill(TEST_PASSWORD);
    await page.waitForTimeout(800);

    // Submit
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`);
    await page.waitForTimeout(2500);

    // Ensure child exists
    await ensureChildExists(page);

    // Show dashboard
    await page.waitForTimeout(1500);
  });

  // ============================================
  // 2. DASHBOARD & CHILDREN MANAGEMENT
  // ============================================
//   test('2-dashboard-children', async ({ page }) => {
//     console.log('Recording: Dashboard & Children');

//     await login(page);
//     await ensureChildExists(page);

//     // Show dashboard with children cards
//     await page.waitForTimeout(1000);
    
//     // Scroll down to see more children
//     await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
//     await page.waitForTimeout(1500);

//     // Show add child button
//     const addBtn = page.locator('button[aria-label="Adaugă copil"]').first();
//     if (await addBtn.isVisible()) {
//       await addBtn.click();
//       await page.waitForTimeout(1200);
      
//       // Show add child modal
//       await page.waitForTimeout(1500);
      
//       // Close modal
//       await page.click('button:has-text("✕")');
//       await page.waitForTimeout(800);
//     }
//   });

//   // ============================================
//   // 3. VACCINATIONS (FREE FEATURE)
//   // ============================================
//   test('3-feature-vaccinations', async ({ page }) => {
//     console.log('Recording: Vaccinations Feature');

//     await login(page);
//     await ensureChildExists(page);
//     await page.waitForTimeout(500);

//     // Select child from dashboard
//     await selectChild(page);

//     // Click vaccinations in drawer
//     await page.click('button:has-text("Vaccinări")');
//     await page.waitForURL(`${BASE_URL}/timeline`);
//     await page.waitForTimeout(2000);

//     // Show vaccination timeline
//     await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
//     await page.waitForTimeout(1500);

//     // Show next scheduled vaccination
//     await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
//     await page.waitForTimeout(1500);

//     // Return to dashboard
//     await returnToLanding(page);
//   });

//   // ============================================
//   // 4. MEASUREMENTS (PRO FEATURE)
//   // ============================================
//   test('4-feature-measurements', async ({ page }) => {
//     console.log('Recording: Measurements Feature');

//     await login(page);
//     await ensureChildExists(page);
//     await page.waitForTimeout(500);

//     // Select child
//     await selectChild(page);

//     // Click measurements
//     await page.click('button:has-text("Măsurări")');
//     await page.waitForURL(`${BASE_URL}/measurements`);
//     await page.waitForTimeout(2000);

//     // Show measurements page
//     await page.waitForTimeout(1000);

//     // Click add measurement
//     const addBtn = page.locator('button').filter({ hasText: '+' }).first();
//     if (await addBtn.isVisible()) {
//       await addBtn.click();
//       await page.waitForTimeout(1200);

//       // Show measurement form
//       await page.waitForTimeout(800);

//       // Close modal (press Escape)
//       await page.press('input', 'Escape');
//       await page.waitForTimeout(800);
//     }

//     // Return to dashboard
//     await returnToLanding(page);
//   });

//   // ============================================
//   // 5. FEEDING (PRO FEATURE)
//   // ============================================
//   test('5-feature-feeding', async ({ page }) => {
//     console.log('Recording: Feeding Feature');

//     await login(page);
//     await ensureChildExists(page);
//     await page.waitForTimeout(500);

//     // Select child
//     await selectChild(page);

//     // Click feeding
//     await page.click('button:has-text("Alimentație")');
//     await page.waitForURL(`${BASE_URL}/feeding`);
//     await page.waitForTimeout(2000);

//     // Show feeding page
//     await page.waitForTimeout(1000);

//     // Show add feeding option
//     const addBtn = page.locator('button').filter({ hasText: '+' }).first();
//     if (await addBtn.isVisible()) {
//       await addBtn.click();
//       await page.waitForTimeout(1200);
      
//       // Show feeding options
//       await page.waitForTimeout(1500);
      
//       // Close
//       await page.press('input', 'Escape');
//       await page.waitForTimeout(800);
//     }

//     // Return to dashboard
//     await returnToLanding(page);
//   });

//   // ============================================
//   // 6. DIVERSIFICARE (PRO FEATURE)
//   // ============================================
//   test('6-feature-diversificare', async ({ page }) => {
//     console.log('Recording: Diversificare Feature');

//     await login(page);
//     await ensureChildExists(page);
//     await page.waitForTimeout(500);

//     // Select child
//     await selectChild(page);

//     // Click diversificare
//     await page.click('button:has-text("Diversificare")');
//     await page.waitForURL(`${BASE_URL}/diversificare`);
//     await page.waitForTimeout(2000);

//     // Show diversificare timeline
//     await page.waitForTimeout(1000);

//     // Scroll through timeline
//     await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
//     await page.waitForTimeout(1500);

//     // Show add food button
//     const addBtn = page.locator('button').filter({ hasText: '+' }).first();
//     if (await addBtn.isVisible()) {
//       await addBtn.click();
//       await page.waitForTimeout(1200);
      
//       // Show food selection
//       await page.waitForTimeout(1500);
      
//       // Close
//       await page.press('input', 'Escape');
//       await page.waitForTimeout(800);
//     }

//     // Return to dashboard
//     await returnToLanding(page);
//   });

//   // ============================================
//   // 7. TEETHING (PRO FEATURE)
//   // ============================================
//   test('7-feature-teething', async ({ page }) => {
//     console.log('Recording: Teething Feature');

//     await login(page);
//     await ensureChildExists(page);
//     await page.waitForTimeout(500);

//     // Select child
//     await selectChild(page);

//     // Click teething
//     await page.click('button:has-text("Dentiție")');
//     await page.waitForURL(`${BASE_URL}/teething`);
//     await page.waitForTimeout(2000);

//     // Show teething page
//     await page.waitForTimeout(1000);

//     // Show tooth tracking
//     await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
//     await page.waitForTimeout(1500);

//     // Show add tooth button
//     const addBtn = page.locator('button').filter({ hasText: '+' }).first();
//     if (await addBtn.isVisible()) {
//       await addBtn.click();
//       await page.waitForTimeout(1200);
      
//       // Show tooth options
//       await page.waitForTimeout(1500);
      
//       // Close
//       await page.press('input', 'Escape');
//       await page.waitForTimeout(800);
//     }

//     // Return to dashboard
//     await returnToLanding(page);
//   });

//   // ============================================
//   // 8. SLEEP TRACKING (PRO FEATURE)
//   // ============================================
//   test('8-feature-sleep', async ({ page }) => {
//     console.log('Recording: Sleep Tracking Feature');

//     await login(page);
//     await ensureChildExists(page);
//     await page.waitForTimeout(500);

//     // Select child
//     await selectChild(page);

//     // Click sleep
//     await page.click('button:has-text("Somn")');
//     await page.waitForURL(`${BASE_URL}/sleeping`);
//     await page.waitForTimeout(2000);

//     // Show sleep analytics
//     await page.waitForTimeout(1000);

//     // Show chart/statistics
//     await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
//     await page.waitForTimeout(1500);

//     // Show add sleep session button
//     const addBtn = page.locator('button').filter({ hasText: '+' }).first();
//     if (await addBtn.isVisible()) {
//       await addBtn.click();
//       await page.waitForTimeout(1200);
      
//       // Show sleep form
//       await page.waitForTimeout(1500);
      
//       // Close
//       await page.press('input', 'Escape');
//       await page.waitForTimeout(800);
//     }

//     // Return to dashboard
//     await returnToLanding(page);
//   });

//   // ============================================
//   // 9. DEVELOPMENT TRACKING (PRO FEATURE)
//   // ============================================
//   test('9-feature-development', async ({ page }) => {
//     console.log('Recording: Development Tracking Feature');

//     await login(page);
//     await ensureChildExists(page);
//     await page.waitForTimeout(500);

//     // Select child
//     await selectChild(page);

//     // Click development
//     await page.click('button:has-text("Dezvoltare")');
//     await page.waitForURL(`${BASE_URL}/development`);
//     await page.waitForTimeout(2000);

//     // Show development milestones
//     await page.waitForTimeout(1000);

//     // Scroll through milestones
//     await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
//     await page.waitForTimeout(1500);

//     // Show add milestone button
//     const addBtn = page.locator('button').filter({ hasText: '+' }).first();
//     if (await addBtn.isVisible()) {
//       await addBtn.click();
//       await page.waitForTimeout(1200);
      
//       // Show milestone form
//       await page.waitForTimeout(1500);
      
//       // Close
//       await page.press('input', 'Escape');
//       await page.waitForTimeout(800);
//     }

//     // Return to dashboard
//     await returnToLanding(page);
//   });

//   // ============================================
//   // 10. GLOBAL INVENTORY - DIAPERS
//   // ============================================
//   test('10-global-diapers', async ({ page }) => {
//     console.log('Recording: Diapers Global Inventory');

//     await login(page);

//     // Navigate to diapers directly (no child selection needed)
//     await page.goto(`${BASE_URL}/diapers`);
//     await page.waitForTimeout(2000);

//     // Show diapers page
//     await page.waitForTimeout(1000);

//     // Show inventory
//     await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
//     await page.waitForTimeout(1500);

//     // Show add diapers button
//     const addBtn = page.locator('button').filter({ hasText: '+' }).first();
//     if (await addBtn.isVisible()) {
//       await addBtn.click();
//       await page.waitForTimeout(1200);
      
//       // Show add form
//       await page.waitForTimeout(1500);
      
//       // Close
//       await page.press('input', 'Escape');
//       await page.waitForTimeout(800);
//     }

//     // Return to dashboard
//     await returnToLanding(page);
//   });

//   // ============================================
//   // 11. GLOBAL INVENTORY - FORMULA
//   // ============================================
//   test('11-global-formula', async ({ page }) => {
//     console.log('Recording: Formula Global Inventory');

//     await login(page);

//     // Navigate to formula directly
//     await page.goto(`${BASE_URL}/formula`);
//     await page.waitForTimeout(2000);

//     // Show formula page
//     await page.waitForTimeout(1000);

//     // Show inventory
//     await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
//     await page.waitForTimeout(1500);

//     // Show add formula button
//     const addBtn = page.locator('button').filter({ hasText: '+' }).first();
//     if (await addBtn.isVisible()) {
//       await addBtn.click();
//       await page.waitForTimeout(1200);
      
//       // Show add form
//       await page.waitForTimeout(1500);
      
//       // Close
//       await page.press('input', 'Escape');
//       await page.waitForTimeout(800);
//     }

//     // Return to dashboard
//     await returnToLanding(page);
//   });

//   // ============================================
//   // 12. MEDICINES (PRO FEATURE)
//   // ============================================
//   test('12-feature-medicines', async ({ page }) => {
//     console.log('Recording: Medicines Cabinet');

//     await login(page);
//     await ensureChildExists(page);
//     await page.waitForTimeout(500);

//     // Navigate to medicines
//     await page.goto(`${BASE_URL}/meds`);
//     await page.waitForTimeout(2000);

//     // Show medicines page
//     await page.waitForTimeout(1000);

//     // Show medicines list
//     await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
//     await page.waitForTimeout(1500);

//     // Show add medicine button
//     const addBtn = page.locator('button').filter({ hasText: '+' }).first();
//     if (await addBtn.isVisible()) {
//       await addBtn.click();
//       await page.waitForTimeout(1200);
      
//       // Show add form
//       await page.waitForTimeout(1500);
      
//       // Close
//       await page.press('input', 'Escape');
//       await page.waitForTimeout(800);
//     }

//     // Return to dashboard
//     await returnToLanding(page);
//   });

//   // ============================================
//   // 13. SETTINGS & ACCOUNT
//   // ============================================
//   test('13-settings-account', async ({ page }) => {
//     console.log('Recording: Settings & Account');

//     await login(page);

//     // Navigate to settings
//     await page.goto(`${BASE_URL}/settings`);
//     await page.waitForTimeout(2000);

//     // Show settings page
//     await page.waitForTimeout(1000);

//     // Scroll through settings
//     await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
//     await page.waitForTimeout(1500);

//     // Show more settings
//     await page.evaluate(() => window.scrollBy(0, window.innerHeight / 2));
//     await page.waitForTimeout(1500);

//     // Return to dashboard
//     await returnToLanding(page);
//   });

//   // ============================================
//   // 14. COMPLETE WORKFLOW - DESKTOP VIEW
//   // ============================================
//   test('14-complete-workflow-desktop', async ({ page }) => {
//     console.log('Recording: Complete Workflow Desktop');

//     // Set desktop resolution
//     await page.setViewportSize({ width: 1280, height: 720 });

//     await login(page);
//     await ensureChildExists(page);

//     // Show dashboard
//     await page.waitForTimeout(1500);

//     // Select child and open drawer
//     await selectChild(page);

//     // Show all features available
//     await page.waitForTimeout(1500);

//     // Close drawer
//     await closeDrawer(page);

//     // Navigate to settings
//     await page.goto(`${BASE_URL}/settings`);
//     await page.waitForTimeout(2000);

//     // Back to home
//     await page.goto(`${BASE_URL}/`);
//     await page.waitForTimeout(1500);
//   });

//   // ============================================
//   // 15. MOBILE COMPLETE FLOW
//   // ============================================
//   test('15-mobile-complete-flow', async ({ page }) => {
//     console.log('Recording: Mobile Complete Flow');

//     // Use iPhone 12 viewport
//     await page.setViewportSize({ width: 390, height: 844 });

//     await login(page);
//     await ensureChildExists(page);

//     // Show dashboard
//     await page.waitForTimeout(1500);

//     // Select child
//     await selectChild(page);

//     // Open multiple features
//     await page.click('button:has-text("Vaccinări")');
//     await page.waitForURL(`${BASE_URL}/timeline`);
//     await page.waitForTimeout(2000);

//     // Show timeline
//     await page.evaluate(() => window.scrollBy(0, 300));
//     await page.waitForTimeout(1000);

//     // Go back
//     await returnToLanding(page);

//     // Open another feature
//     await selectChild(page);
    
//     await page.click('button:has-text("Somn")');
//     await page.waitForURL(`${BASE_URL}/sleeping`);
//     await page.waitForTimeout(2000);

//     // Show sleep feature
//     await page.evaluate(() => window.scrollBy(0, 300));
//     await page.waitForTimeout(1000);

//     // Return
//     await returnToLanding(page);
//   });
});
