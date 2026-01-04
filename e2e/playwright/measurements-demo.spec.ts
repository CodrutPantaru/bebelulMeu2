import { test } from '@playwright/test';

/**
 * Professional Demo Video: Measurements Feature
 * 
 * Flow: Login → Landing → Select Child → Open Measurements → Show Content → Add Item → Return
 * 
 * Features Demonstrated:
 * - WHO Percentile charts (P3, P50, P97)
 * - 3 measurement types: Height, Weight, Head Circumference
 * - Add measurement with form
 * - Chart visualization with trend lines
 * - Professional presentation for potential clients
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:4200';
const TEST_EMAIL = 'demo@bebelu.com';
const TEST_PASSWORD = 'DemoPassword123!';
const DEMO_CHILD_NAME = 'Luca';
const DEMO_CHILD_BIRTHDATE = '2023-06-15';

test.describe('Bebelul Meu - Measurements Feature Demo', () => {
  
  // ============================================
  // HELPER FUNCTIONS
  // ============================================
  
  async function login(page: any) {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    
    // Type email
    await page.locator('input[type="email"]').click();
    await page.locator('input[type="email"]').fill(TEST_EMAIL);
    await page.waitForTimeout(800);

    // Type password
    await page.locator('input[type="password"]').click();
    await page.locator('input[type="password"]').fill(TEST_PASSWORD);
    await page.waitForTimeout(800);

    // Submit
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/`);
    await page.waitForTimeout(2500);
  }

  async function ensureChildExists(page: any) {
    const childCards = page.locator('[role="button"]').filter({ hasText: /👦|👧/ });
    const childCount = await childCards.count();
    
    if (childCount === 0) {
      console.log('Adding test child...');
      
      const emptyState = page.locator('text=Bine ai venit').first();
      if (await emptyState.isVisible()) {
        await page.click('button:has-text("Începe acum")');
      } else {
        const addBtn = page.locator('button[aria-label="Adaugă copil"]').first();
        await addBtn.click();
      }
      
      await page.waitForTimeout(800);

      // Fill form
      const nameInput = page.locator('input[placeholder*="Luca"]').first();
      await nameInput.fill(DEMO_CHILD_NAME);
      await page.waitForTimeout(500);

      // Gender
      await page.locator('button').filter({ hasText: 'Băiat' }).first().click();
      await page.waitForTimeout(500);

      // Birthdate
      const dateInput = page.locator('input[type="date"]');
      await dateInput.fill(DEMO_CHILD_BIRTHDATE);
      await page.waitForTimeout(500);

      // Save
      await page.locator('button').filter({ hasText: 'Salvează' }).first().click();
      await page.waitForTimeout(2000);
    }
  }

  async function selectChild(page: any) {
    const childCard = page.locator('[role="button"]').filter({ hasText: /👦|👧/ }).first();
    await childCard.click();
    await page.waitForTimeout(1200);
  }

  async function returnToLanding(page: any) {
    await page.goto(`${BASE_URL}/`);
    await page.waitForTimeout(1500);
  }

  // ============================================
  // MEASUREMENTS FEATURE DEMO - PROFESSIONAL
  // ============================================
  test('measurements-feature-professional', async ({ page }) => {
    console.log('Recording: Professional Measurements Feature Demo');

    // STEP 1: Login with natural timing
    console.log('Step 1: Logging in...');
    await login(page);
    await page.waitForTimeout(500);

    // STEP 2: Ensure child exists
    console.log('Step 2: Ensuring test child exists...');
    await ensureChildExists(page);
    await page.waitForTimeout(500);

    // STEP 3: Show landing page
    console.log('Step 3: Showing dashboard...');
    await page.goto(`${BASE_URL}/`);
    await page.waitForTimeout(2000);
    
    // Show dashboard with children
    await page.evaluate(() => window.scrollBy(0, 200));
    await page.waitForTimeout(1500);

    // STEP 4: Select child and open drawer
    console.log('Step 4: Selecting child...');
    await selectChild(page);
    await page.waitForTimeout(1200);

    // STEP 5: Click on Measurements feature
    console.log('Step 5: Opening Measurements feature...');
    await page.locator('button').filter({ hasText: 'Măsurări' }).first().click();
    await page.waitForURL(`${BASE_URL}/measurements`);
    await page.waitForTimeout(2500);

    // STEP 6: Show chart section with WHO percentiles
    console.log('Step 6: Showing WHO percentile chart...');
    await page.waitForTimeout(1000);
    
    // Scroll to show full chart
    await page.evaluate(() => window.scrollBy(0, 500));
    await page.waitForTimeout(2000);

    // STEP 7: Switch between measurement types (Height → Weight → Head Circumference)
    console.log('Step 7: Demonstrating measurement types...');
    
    // Show Height measurements
    await page.waitForTimeout(1000);
    
    // Click on Weight tab
    await page.locator('button').filter({ hasText: 'Greutate' }).first().click();
    await page.waitForTimeout(2000);
    console.log('  - Switched to Weight');
    
    // Scroll to see chart
    await page.evaluate(() => window.scrollBy(0, -200));
    await page.waitForTimeout(1500);
    
    // Click on Head Circumference
    await page.locator('button').filter({ hasText: 'Perimetru cranial' }).first().click();
    await page.waitForTimeout(2000);
    console.log('  - Switched to Head Circumference');
    
    // Scroll back
    await page.evaluate(() => window.scrollBy(0, -200));
    await page.waitForTimeout(1500);

    // STEP 8: Back to Height for adding measurement
    console.log('Step 8: Returning to Height...');
    await page.locator('button').filter({ hasText: 'Înălțime' }).first().click();
    await page.waitForTimeout(2000);

    // Scroll up to show full page
    await page.evaluate(() => window.scrollBy(0, -400));
    await page.waitForTimeout(1500);

    // STEP 9: Click Add Measurement button (+ button)
    console.log('Step 9: Opening add measurement form...');
    const addBtn = page.locator('button').filter({ hasText: '+' }).first();
    
    // Scroll to find add button
    await page.evaluate(() => window.scrollBy(0, 300));
    await page.waitForTimeout(1000);
    
    if (await addBtn.isVisible()) {
      await addBtn.click();
      await page.waitForTimeout(1500);
      console.log('  - Add form opened');

      // STEP 10: Show the form fields
      console.log('Step 10: Demonstrating measurement form...');
      await page.waitForTimeout(1200);

      // Show measurement type options
      await page.evaluate(() => window.scrollBy(0, 300));
      await page.waitForTimeout(1500);

      // STEP 11: Fill in a sample measurement
      console.log('Step 11: Filling in sample measurement...');
      
      // Enter value
      const valueInput = page.locator('input[type="number"]').first();
      if (await valueInput.isVisible()) {
        await valueInput.click();
        await valueInput.fill('65.5');
        await page.waitForTimeout(800);
        console.log('  - Entered height value: 65.5 cm');
      }

      // Show date field
      await page.evaluate(() => window.scrollBy(0, 200));
      await page.waitForTimeout(800);

      // STEP 12: Show submit button area
      console.log('Step 12: Form ready to submit...');
      await page.waitForTimeout(1500);

      // STEP 13: Close the modal (don't actually save to keep demo repeatable)
      console.log('Step 13: Closing form...');
      await page.press('Escape');
      await page.waitForTimeout(1200);
      console.log('  - Form closed');
    }

    // STEP 14: Scroll to show legend/info section
    console.log('Step 14: Showing WHO percentile information...');
    await page.evaluate(() => window.scrollBy(0, -400));
    await page.waitForTimeout(1500);
    
    await page.evaluate(() => window.scrollBy(0, 400));
    await page.waitForTimeout(1500);

    // STEP 15: Click back button to return to dashboard
    console.log('Step 15: Returning to dashboard...');
    const backButton = page.locator('[class*="back"]').first();
    if (await backButton.isVisible().catch(() => false)) {
      await backButton.click();
    } else {
      await returnToLanding(page);
    }
    
    await page.waitForTimeout(1500);
    console.log('Recording complete: Professional Measurements Feature Demo');
  });

  // ============================================
  // MEASUREMENTS FEATURE - MOBILE VIEW
  // ============================================
  test('measurements-feature-mobile', async ({ page }) => {
    console.log('Recording: Measurements Feature - Mobile View');

    // Set mobile viewport (iPhone 12)
    await page.setViewportSize({ width: 390, height: 844 });
    
    await login(page);
    await ensureChildExists(page);
    await page.waitForTimeout(500);

    // Show dashboard
    await page.goto(`${BASE_URL}/`);
    await page.waitForTimeout(2000);

    // Select child
    await selectChild(page);
    await page.waitForTimeout(1200);

    // Open Measurements
    await page.locator('button').filter({ hasText: 'Măsurări' }).first().click();
    await page.waitForURL(`${BASE_URL}/measurements`);
    await page.waitForTimeout(2500);

    // Show chart on mobile
    await page.evaluate(() => window.scrollBy(0, 300));
    await page.waitForTimeout(2000);

    // Show tabs
    await page.evaluate(() => window.scrollBy(0, -300));
    await page.waitForTimeout(1500);

    // Switch measurements on mobile
    await page.locator('button').filter({ hasText: 'Greutate' }).first().click();
    await page.waitForTimeout(2000);

    // Show chart
    await page.evaluate(() => window.scrollBy(0, 300));
    await page.waitForTimeout(1500);

    // Return
    await returnToLanding(page);
  });

  // ============================================
  // MEASUREMENTS FEATURE - DESKTOP VIEW
  // ============================================
  test('measurements-feature-desktop', async ({ page }) => {
    console.log('Recording: Measurements Feature - Desktop View');

    // Set desktop viewport
    await page.setViewportSize({ width: 1280, height: 720 });
    
    await login(page);
    await ensureChildExists(page);
    await page.waitForTimeout(500);

    // Show dashboard
    await page.goto(`${BASE_URL}/`);
    await page.waitForTimeout(2000);

    // Select child
    await selectChild(page);
    await page.waitForTimeout(1200);

    // Open Measurements
    await page.locator('button').filter({ hasText: 'Măsurări' }).first().click();
    await page.waitForURL(`${BASE_URL}/measurements`);
    await page.waitForTimeout(2500);

    // Show full page on desktop
    await page.waitForTimeout(1500);

    // Demonstrate all three measurement types
    console.log('Showing Height chart...');
    await page.waitForTimeout(2000);

    console.log('Switching to Weight...');
    await page.locator('button').filter({ hasText: 'Greutate' }).first().click();
    await page.waitForTimeout(2500);

    console.log('Switching to Head Circumference...');
    await page.locator('button').filter({ hasText: 'Perimetru cranial' }).first().click();
    await page.waitForTimeout(2500);

    console.log('Back to Height...');
    await page.locator('button').filter({ hasText: 'Înălțime' }).first().click();
    await page.waitForTimeout(2000);

    // Scroll to show info
    await page.evaluate(() => window.scrollBy(0, 400));
    await page.waitForTimeout(1500);

    // Return
    await returnToLanding(page);
  });

  // ============================================
  // MEASUREMENTS WORKFLOW - COMPLETE STORY
  // ============================================
  test('measurements-complete-workflow', async ({ page }) => {
    console.log('Recording: Complete Measurements Workflow');

    // Setup
    await login(page);
    await ensureChildExists(page);
    await page.waitForTimeout(500);

    // Go to Measurements directly
    await page.goto(`${BASE_URL}/measurements`);
    await page.waitForTimeout(2500);

    // SCENE 1: Overview - All three measurement types
    console.log('Scene 1: Measurement Overview');
    await page.waitForTimeout(1500);

    // Show Height percentiles
    await page.evaluate(() => window.scrollBy(0, 400));
    await page.waitForTimeout(2000);

    // SCENE 2: Switch to Weight
    console.log('Scene 2: Weight Percentiles');
    await page.evaluate(() => window.scrollBy(0, -400));
    await page.waitForTimeout(1000);
    
    await page.locator('button').filter({ hasText: 'Greutate' }).first().click();
    await page.waitForTimeout(2000);

    await page.evaluate(() => window.scrollBy(0, 400));
    await page.waitForTimeout(2000);

    // SCENE 3: Switch to Head Circumference
    console.log('Scene 3: Head Circumference Percentiles');
    await page.evaluate(() => window.scrollBy(0, -400));
    await page.waitForTimeout(1000);
    
    await page.locator('button').filter({ hasText: 'Perimetru cranial' }).first().click();
    await page.waitForTimeout(2000);

    await page.evaluate(() => window.scrollBy(0, 400));
    await page.waitForTimeout(2000);

    // SCENE 4: Add measurement form
    console.log('Scene 4: Adding Measurement');
    await page.evaluate(() => window.scrollBy(0, -400));
    await page.waitForTimeout(1000);

    const addBtn = page.locator('button').filter({ hasText: '+' }).first();
    if (await addBtn.isVisible()) {
      await addBtn.click();
      await page.waitForTimeout(1500);

      // Show form
      await page.waitForTimeout(1500);

      // Close
      await page.press('Escape');
      await page.waitForTimeout(1000);
    }

    // SCENE 5: Return to dashboard
    console.log('Scene 5: Return to Dashboard');
    await returnToLanding(page);
    await page.waitForTimeout(1500);

    console.log('Complete workflow recording finished');
  });
});
