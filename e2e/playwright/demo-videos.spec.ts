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

test.describe('Bebelul Meu - Demo Video Clips', () => {
  // Helper function to login
  async function login(page: any) {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', TEST_EMAIL);
    await page.fill('input[type="password"]', TEST_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`);
    await page.waitForTimeout(2000);
  }

  // Helper function to ensure a child exists
  async function ensureChildExists(page: any) {
    // Check if we need to add a child
    const addChildButton = page.locator('button:has-text("Începe acum")').first();
    const childExists = await page.locator('[role="button"]').filter({ hasText: /👦|👧/ }).first().isVisible().catch(() => false);

    if (!childExists) {
      console.log('📝 No child found, adding one...');
      // Click add child button
      await addChildButton.click();
      await page.waitForTimeout(1000);

      // Fill form
      await page.fill('input[placeholder*="Luca"]', DEMO_CHILD_NAME);
      await page.waitForTimeout(300);

      // Select gender - Băiat
      await page.click('button:has-text("👦 Băiat")');
      await page.waitForTimeout(300);

      // Fill birth date
      const dateInput = page.locator('input[type="date"]');
      await dateInput.click();
      await dateInput.fill(DEMO_CHILD_BIRTHDATE);
      await page.waitForTimeout(300);

      // Save
      await page.click('button:has-text("Salvează")');
      await page.waitForTimeout(1500);
      console.log('✅ Child added successfully');
    } else {
      console.log('✅ Child already exists');
    }
  }

  // ============================================
  // 1. INTRO & LOGIN FLOW
  // ============================================
  test('1-intro-and-login', async ({ page }) => {
    // Start recording
    console.log('📹 Recording: Intro & Login Flow');

    // 1. Show login page
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    console.log('📄 Login page loaded');

    // 2. Fill email with human-like speed
    await page.locator('input[type="email"]').click();
    await page.locator('input[type="email"]').fill(TEST_EMAIL);
    await page.waitForTimeout(500);

    // 3. Fill password
    await page.locator('input[type="password"]').click();
    await page.locator('input[type="password"]').fill(TEST_PASSWORD);
    await page.waitForTimeout(500);

    // 4. Submit
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`, { timeout: 10000 });
    await page.waitForTimeout(2000);
    console.log('✅ Login complete');

    // Ensure child exists for other tests
    await ensureChildExists(page);
  });

  // ============================================
  // 2. ADD CHILD FLOW
  // ============================================
  test('2-add-child-modal', async ({ page }) => {
    console.log('📹 Recording: Add Child Modal');

    // Login first
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', TEST_EMAIL);
    await page.fill('input[type="password"]', TEST_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`);
    await page.waitForTimeout(2000);

    // Check if we need to add a child
    const addChildButton = await page.locator('button:has-text("Adaugă copil")').first();
    if (await addChildButton.isVisible()) {
      // Click add child button
      await addChildButton.click();
      await page.waitForTimeout(1000);

      // Fill form
      await page.fill('input[placeholder*="Luca"]', DEMO_CHILD_NAME);
      await page.waitForTimeout(300);

      // Select gender - Băiat
      await page.click('button:has-text("👦 Băiat")');
      await page.waitForTimeout(300);

      // Fill birth date
      const dateInput = page.locator('input[type="date"]');
      await dateInput.click();
      await dateInput.fill(DEMO_CHILD_BIRTHDATE);
      await page.waitForTimeout(300);

      // Save
      await page.click('button:has-text("Salvează")');
      await page.waitForTimeout(1500);
      console.log('✅ Child added');
    } else {
      console.log('⚠️ Child already exists');
    }
  });

  // ============================================
  // 3. VACCINATIONS (FREE FEATURE)
  // ============================================
  test('3-vaccinations-timeline', async ({ page }) => {
    console.log('📹 Recording: Vaccinations Timeline');

    // Login
    await login(page);

    // Ensure child exists
    await ensureChildExists(page);

    // Open child drawer
    const childCard = page.locator('[role="button"]').filter({ hasText: /👦|👧/ }).first();
    await childCard.click();
    await page.waitForTimeout(1000);

    // Navigate to vaccinations
    await page.click('button:has-text("Vaccinări")');
    await page.waitForURL(`${BASE_URL}/timeline`);
    await page.waitForTimeout(2000);

    // Scroll down to show vaccines
    await page.evaluate(() => window.scrollBy(0, window.innerHeight));
    await page.waitForTimeout(1500);
    console.log('✅ Vaccinations page shown');
  });

  // ============================================
  // 4. MEASUREMENTS (PRO FEATURE)
  // ============================================
  test('4-measurements-tracking', async ({ page }) => {
    console.log('📹 Recording: Measurements Tracking');

    // Login
    await login(page);

    // Ensure child exists
    await ensureChildExists(page);

    // Open child drawer
    const childCard = page.locator('[role="button"]').filter({ hasText: /👦|👧/ }).first();
    await childCard.click();
    await page.waitForTimeout(1000);

    // Navigate to measurements
    await page.click('button:has-text("Măsurări")');
    await page.waitForURL(`${BASE_URL}/measurements`);
    await page.waitForTimeout(2000);

    // Show add measurement modal
    const addButton = page.locator('[role="button"]:has-text("+")').last();
    if (await addButton.isVisible()) {
      await addButton.click();
      await page.waitForTimeout(1000);
      console.log('✅ Add measurement modal shown');
    }
  });

  // ============================================
  // 5. DIAPERS TRACKING (FREE FEATURE)
  // ============================================
  test('5-diapers-global', async ({ page }) => {
    console.log('📹 Recording: Diapers Tracking');

    // Login
    await login(page);

    // Navigate to diapers (global inventory)
    await page.goto(`${BASE_URL}/diapers`);
    await page.waitForTimeout(2000);

    // Scroll to show content
    await page.evaluate(() => window.scrollBy(0, window.innerHeight));
    await page.waitForTimeout(1500);
    console.log('✅ Diapers page shown');
  });

  // ============================================
  // 6. SLEEP TRACKING
  // ============================================
  test('6-sleep-tracking', async ({ page }) => {
    console.log('📹 Recording: Sleep Tracking');

    // Login
    await login(page);

    // Ensure child exists
    await ensureChildExists(page);

    // Open child drawer
    const childCard = page.locator('[role="button"]').filter({ hasText: /👦|👧/ }).first();
    await childCard.click();
    await page.waitForTimeout(1000);

    // Navigate to sleep
    await page.click('button:has-text("Somn")');
    await page.waitForURL(`${BASE_URL}/sleeping`);
    await page.waitForTimeout(2000);

    // Show sleep chart
    await page.evaluate(() => window.scrollBy(0, window.innerHeight));
    await page.waitForTimeout(1500);
    console.log('✅ Sleep tracking shown');
  });

  // ============================================
  // 7. SETTINGS & PROFILE
  // ============================================
  test('7-settings-profile', async ({ page }) => {
    console.log('📹 Recording: Settings & Profile');

    // Login
    await login(page);

    // Open menu
    await page.click('.user-avatar-btn');
    await page.waitForTimeout(800);

    // Click settings
    await page.click('a[href="/settings"]');
    await page.waitForURL(`${BASE_URL}/settings`);
    await page.waitForTimeout(2000);

    // Scroll to show settings
    await page.evaluate(() => window.scrollBy(0, window.innerHeight));
    await page.waitForTimeout(1500);
    console.log('✅ Settings page shown');
  });

  // ============================================
  // 8. FULL APP WALKTHROUGH (DESKTOP)
  // ============================================
  test('8-full-walkthrough-desktop', async ({ page }) => {
    console.log('📹 Recording: Full App Walkthrough (Desktop)');

    // Set desktop viewport
    await page.setViewportSize({ width: 1280, height: 720 });

    // 1. Login
    await login(page);

    // 2. Ensure child exists
    await ensureChildExists(page);

    // 3. Show dashboard
    await page.waitForTimeout(1500);

    // 4. Navigate through pages
    const pages = [
      { href: '/timeline', label: 'Vaccinări' },
      { href: '/diapers', label: 'Scutece' },
      { href: '/settings', label: 'Setări' },
    ];

    for (const p of pages) {
      await page.goto(`${BASE_URL}${p.href}`);
      await page.waitForTimeout(2000);
    }

    console.log('✅ Desktop walkthrough complete');
  });

  // ============================================
  // 9. GOOGLE DRIVE SYNC
  // ============================================
  test('9-google-drive-sync', async ({ page }) => {
    console.log('📹 Recording: Google Drive Sync Feature');

    // Login
    await login(page);

    // Open menu to show drive status
    await page.click('.user-avatar-btn');
    await page.waitForTimeout(1000);

    // Show Google Drive section
    await page.evaluate(() => {
      const driveSection = document.querySelector('[class*="drive"]');
      if (driveSection) driveSection.scrollIntoView();
    });
    await page.waitForTimeout(2000);

    console.log('✅ Google Drive sync shown');
  });

  // ============================================
  // 10. MOBILE INSTALLATION (PWA)
  // ============================================
  test('10-pwa-installation', async ({ page }) => {
    console.log('📹 Recording: PWA Installation');

    // Use iPhone device preset
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Show install prompt simulation
    console.log('⚠️ Note: Install prompt depends on browser/OS. Manual demo may be needed.');
    console.log('✅ PWA demo prepared');
  });
});
