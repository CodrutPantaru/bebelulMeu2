import { expect, test } from '@playwright/test';

test.describe('analytics consent', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('app-language', 'ro');
      localStorage.setItem('hasSeenFreeTrialWelcome', 'true');
      (window as any).__env__ = {
        ...(window as any).__env__,
        ENABLE_ANALYTICS: true,
        GA_MEASUREMENT_ID: 'G-TEST123',
      };
    });
  });

  test('does not request analytics before consent and remembers rejection', async ({ page }) => {
    const analyticsRequests: string[] = [];
    page.on('request', (request) => {
      if (/googletagmanager|google-analytics/.test(request.url())) {
        analyticsRequests.push(request.url());
      }
    });

    await page.goto('/settings');

    const dialog = page.getByRole('dialog', { name: 'Ajută-ne să îmbunătățim Bebelul Meu' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Doar necesare' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Permite statistici' })).toBeVisible();
    expect(analyticsRequests).toEqual([]);

    await dialog.getByRole('button', { name: 'Doar necesare' }).click();
    await expect(dialog).toBeHidden();
    expect(analyticsRequests).toEqual([]);

    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('bebelul-meu:privacy-consent:v2') ?? '{}'),
    );
    expect(stored).toMatchObject({ version: 2, necessary: true, analytics: false });

    await page.reload();
    await expect(dialog).toBeHidden();
    expect(analyticsRequests).toEqual([]);
  });

  test('can grant and withdraw analytics from settings', async ({ page }) => {
    const analyticsRequest = page.waitForRequest(
      (request) => request.url().includes('googletagmanager.com/gtag/js'),
    );

    await page.goto('/settings');
    await page.getByRole('button', { name: 'Doar necesare' }).click();

    const analyticsSwitch = page.getByRole('switch', {
      name: 'Permite statisticile de utilizare',
    });
    await expect(analyticsSwitch).toHaveAttribute('aria-checked', 'false');
    await analyticsSwitch.click();
    await analyticsRequest;
    await expect(analyticsSwitch).toHaveAttribute('aria-checked', 'true');

    await analyticsSwitch.click();
    await expect(analyticsSwitch).toHaveAttribute('aria-checked', 'false');
  });
});
