import { test, expect } from '@playwright/test';

// Config
const BASE_URL = process.env.BASE_URL || 'http://localhost:4200';
const TEST_EMAIL = process.env.TEST_EMAIL || 'demo@bebelu.com';
const TEST_PASSWORD = process.env.TEST_PASSWORD || 'DemoPassword123!';
const CHILD_NAME = process.env.CHILD_NAME || 'Luca';
const CHILD_BIRTHDATE = process.env.CHILD_BIRTHDATE || '2023-06-15';

async function login(page: any) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.click('input[type="email"]');
  await page.type('input[type="email"]', TEST_EMAIL, { delay: 50 });
  await page.click('input[type="password"]');
  await page.type('input[type="password"]', TEST_PASSWORD, { delay: 70 });
  await page.click('button[type="submit"]');
  await page.waitForURL(`${BASE_URL}/`);
}

async function addChildIfMissing(page: any) {
  // Try multiple selectors for the add-child entry point
  const addSelectors = [
    'button:has-text("Adaugă copil")',
    'button:has-text("Începe acum")',
    'button.add-inline-btn',
    '[aria-label="Adaugă copil"]',
  ];

  let addBtnFound = false;
  for (const sel of addSelectors) {
    const locator = page.locator(sel).first();
    if (await locator.count()) {
      try {
        if (await locator.isVisible()) {
          await locator.click();
          addBtnFound = true;
          break;
        }
      } catch {}
    }
  }

  if (!addBtnFound) {
    // Child likely already exists; exit
    return false;
  }

  // Fill name
  const nameInput = page.locator('input[placeholder*="Luca"], input[placeholder*="nume" i]');
  await expect(nameInput).toBeVisible();
  await nameInput.click();
  await page.type('input[placeholder*="Luca"], input[placeholder*="nume" i]', CHILD_NAME, { delay: 60 });

  // Select gender (Băiat)
  const genderBoy = page.locator('button:has-text("👦 Băiat")');
  if (await genderBoy.isVisible()) {
    await genderBoy.click();
  }

  // Fill birth date
  const dateInput = page.locator('input[type="date"]');
  await expect(dateInput).toBeVisible();
  await dateInput.fill(CHILD_BIRTHDATE);
  await page.waitForTimeout(300);

  // Save
  const saveBtn = page.locator('button:has-text("Salvează")');
  await expect(saveBtn).toBeVisible();
  await saveBtn.click();
  await page.waitForTimeout(600);

  // Basic assertion: child name area (click target) appears
  await expect(page.locator('.child-card .min-w-0[role="button"]').first()).toBeVisible();
  return true;
}

test('login and add child', async ({ page }) => {
  await login(page);
  const added = await addChildIfMissing(page);
  if (!added) {
    // Ensure dashboard loaded
    await expect(page).toHaveURL(`${BASE_URL}/`);
  }

  // Open child card via name area (click target in header)
  const childNameArea = page.locator('.child-card .min-w-0[role="button"]').first();
  await expect(childNameArea).toBeVisible();
  await childNameArea.click();
  await page.waitForTimeout(600);

  // Go to Vaccinări
  const vaccBtn = page.locator('button:has-text("Vaccinări")');
  await expect(vaccBtn).toBeVisible();
  await vaccBtn.click();
  await page.waitForURL(`${BASE_URL}/timeline`);
  await page.waitForTimeout(800);
});
