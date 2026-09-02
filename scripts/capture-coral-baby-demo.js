const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.BASE_URL || 'https://bebelulmeu.ro';
const EMAIL = 'demo@bebelu.com';
const PASSWORD = 'DemoPassword123!';
const OUT_DIR = path.resolve('marketing', 'demo-coral-baby');

fs.mkdirSync(OUT_DIR, { recursive: true });

async function pause(page, ms = 1100) {
  await page.waitForTimeout(ms);
}

async function dismissOptionalDialogs(page) {
  const trialWelcome = page.locator('app-free-trial-welcome');
  if (await trialWelcome.isVisible().catch(() => false)) {
    const acknowledge = trialWelcome.getByRole('button', { name: /Mulțumim|Thank you|Închide|Close/i }).last();
    await acknowledge.click({ force: true }).catch(() => {});
    await pause(page, 250);
  }
  const labels = ['Am înțeles', 'Închide', 'Close', 'Mai târziu', 'Nu acum'];
  for (const label of labels) {
    const button = page.getByRole('button', { name: label, exact: false }).first();
    if (await button.isVisible().catch(() => false)) {
      await button.click().catch(() => {});
      await pause(page, 250);
    }
  }
}

async function login(page) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
  await dismissOptionalDialogs(page);
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20000 });
  await pause(page, 1800);
  await dismissOptionalDialogs(page);
}

async function ensureDemoChild(page) {
  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await pause(page, 1200);
  await dismissOptionalDialogs(page);

  const existingChild = page.locator('[role="button"]').filter({ hasText: /Matei|Luca|👦|👧/ }).first();
  if (await existingChild.isVisible().catch(() => false)) return;

  const startButton = page.getByRole('button', { name: /Începe acum|Adaugă copil/i }).first();
  if (await startButton.isVisible().catch(() => false)) {
    await startButton.click();
  } else {
    const addButton = page.locator('button[aria-label*="copil" i]').first();
    await addButton.click();
  }
  await pause(page, 500);

  const nameInput = page.locator('input[placeholder*="Luca"], input[name="name"]').first();
  await nameInput.fill('Matei');
  const boyButton = page.getByRole('button', { name: /Băiat/i }).first();
  await boyButton.click();
  await page.locator('input[type="date"]').fill('2026-01-15');
  await page.getByRole('button', { name: /Salvează/i }).first().click();
  await pause(page, 1500);
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  try {

  const setupContext = await browser.newContext({
    viewport: { width: 430, height: 820 },
    locale: 'ro-RO',
    colorScheme: 'light',
  });
  const setupPage = await setupContext.newPage();
  await login(setupPage);
  await ensureDemoChild(setupPage);
  const statePath = path.join(OUT_DIR, 'coral-baby-state.json');
  await setupContext.storageState({ path: statePath });
  await setupContext.close();

  const context = await browser.newContext({
    storageState: statePath,
    viewport: { width: 430, height: 820 },
    locale: 'ro-RO',
    colorScheme: 'light',
    recordVideo: {
      dir: OUT_DIR,
      size: { width: 430, height: 820 },
    },
  });
  const page = await context.newPage();
  const video = page.video();

  await page.goto(`${BASE_URL}/development`, { waitUntil: 'domcontentloaded' });
  await pause(page, 1600);
  await dismissOptionalDialogs(page);

  const rangeButton = page.getByRole('button', { name: /4.*8 luni/i }).first();
  if (await rangeButton.count()) {
    await rangeButton.scrollIntoViewIfNeeded();
    await rangeButton.click();
    await pause(page, 1200);
  }

  const firstCheckbox = page.locator('input[type="checkbox"]').first();
  if (await firstCheckbox.count()) {
    await firstCheckbox.scrollIntoViewIfNeeded();
    const milestoneHeader = firstCheckbox.locator('xpath=..');
    await milestoneHeader.click();
    await pause(page, 1400);
  }

  const editButton = page.getByRole('button', { name: /Editează|Edit/i }).first();
  if (await editButton.count()) {
    await editButton.scrollIntoViewIfNeeded();
    await pause(page, 900);
    await editButton.click();
    await pause(page, 450);
    const note = page.locator('textarea').first();
    await note.pressSequentially('Observație pentru specialist: se ridică sprijinit și preferă partea dreaptă.', { delay: 22 });
    await pause(page, 1000);
    const save = page.getByRole('button', { name: /Salvează|Save/i }).first();
    await save.click();
    await pause(page, 1400);
  }

  if (await firstCheckbox.count()) {
    await firstCheckbox.scrollIntoViewIfNeeded();
    if (!(await firstCheckbox.isChecked())) await firstCheckbox.check();
    await pause(page, 1000);
  }

  const progressButton = page.getByRole('button', { name: /Vezi progresul|Progres/i }).first();
  if (await progressButton.count()) {
    await progressButton.scrollIntoViewIfNeeded();
    await pause(page, 700);
    await progressButton.click();
    await pause(page, 2200);
    const close = page.getByRole('button', { name: /Închide|Close/i }).last();
    if (await close.isVisible().catch(() => false)) await close.click();
    await pause(page, 700);
  }

  await page.goto(`${BASE_URL}/reports`, { waitUntil: 'domcontentloaded' });
  await pause(page, 1500);
  const developmentLabel = page.getByText(/Istoric dezvoltare|Dezvoltare/i).first();
  if (await developmentLabel.count()) {
    await developmentLabel.scrollIntoViewIfNeeded();
    await pause(page, 1700);
  }
  const preview = page.getByText(/Previzualizare rezumat|Rezumat/i).last();
  if (await preview.count()) {
    await preview.scrollIntoViewIfNeeded();
    await pause(page, 1800);
  }

  await context.close();
  const rawPath = await video.path();
  const finalRaw = path.join(OUT_DIR, 'coral-baby-browser-demo.webm');
  if (path.resolve(rawPath) !== path.resolve(finalRaw)) {
    fs.copyFileSync(rawPath, finalRaw);
  }
    console.log(finalRaw);
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
