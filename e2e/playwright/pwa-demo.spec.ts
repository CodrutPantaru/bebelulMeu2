import { test, devices } from '@playwright/test';

test.describe('Bebelul Meu - PWA Demo Video (Mobile)', () => {
  test('demo video walkthrough - mobile', async ({ page, context }) => {
    context.tracing.start({ 
      screenshots: true, 
      snapshots: true,
      sources: true 
    });

    // 1. Login
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.waitForLoadState('domcontentloaded');
    console.log('🔑 Login Page');
    await page.waitForTimeout(2000);

    // Fill login form
    await page.fill('input[type="email"]', 'demo@bebelu.com');
    await page.fill('input[type="password"]', 'DemoPassword123!');
    await page.click('button[type="submit"]');
    
    // After login, should redirect to / (landing page)
    await page.waitForURL('/', { waitUntil: 'networkidle' });
    console.log('✅ Logged In - Landing Page');
    await page.waitForTimeout(2000);

    // 2. Check if child exists - if "Începe acum" button is visible, add a demo child
    const noChildrenState = await page.locator('text=Bine ai venit!').isVisible().catch(() => false);
    
    if (noChildrenState) {
      console.log('👶 No children - Adding Demo Child');
      await page.click('button:has-text("Începe acum")');
      await page.waitForTimeout(1000);
      
      // Fill child form in modal
      await page.fill('input[placeholder*="Maria"]', 'Copilul Demo');
      
      // Click on gender button (Băiat/Fată) - look for the button with 👦
      await page.click('button:has-text("👦 Băiat")');
      await page.waitForTimeout(500);
      
      // Fill birth date
      await page.fill('input[type="date"]', '2023-06-15');
      
      // Save button
      await page.click('button:has-text("Salvează")');
      await page.waitForTimeout(1500);
    }

    // 3. Now we have children - click on a child card to open drawer
    await page.locator('[role="button"]:has-text("👦")').first().click();
    await page.waitForTimeout(1500);
    console.log('📋 Child Drawer Opened');

    // 4. Navigate to Timeline (free access)
    await page.click('button:has-text("Vaccinări")');
    await page.waitForLoadState('domcontentloaded');
    console.log('💉 Timeline/Vaccinări Page');
    await page.waitForTimeout(2500);

    // 5. Go back and open drawer again for next navigation
    await page.click('a[href="/"]');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);

    // 6. Navigate to Measurements (PRO)
    await page.locator('[role="button"]:has-text("👦")').first().click();
    await page.waitForTimeout(1000);
    
    await page.click('button:has-text("Măsurări")');
    await page.waitForLoadState('domcontentloaded');
    console.log('📊 Measurements Page');
    await page.waitForTimeout(2500);

    // 8. Navigate to Diapers (free, generic - via footer)
    await page.click('a[href="/"]');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);
    
    await page.click('a[href="/diapers"]');
    await page.waitForLoadState('domcontentloaded');
    console.log('🧷 Diapers Page');
    await page.waitForTimeout(2500);

    // Show Google Drive sync badge in header
    await page.click('a[href="/"]');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);
    
    await page.click('.user-avatar-btn');
    await page.waitForTimeout(800);
    console.log('☁️ Google Drive Status Visible');
    await page.waitForTimeout(2000);

    // Close menu
    await page.click('body');
    await page.waitForTimeout(1000);

    console.log('🏠 Back at Home');
    await page.waitForTimeout(2000);

    await context.tracing.stop({ 
      path: 'test-results/pwa-demo-walkthrough.zip' 
    });

    console.log('✨ Demo video recording complete!');
  });

  test('quick demo - measurements only', async ({ page, context }) => {
    test.use({ ...devices['iPhone 12'] });
    
    context.tracing.start({ 
      screenshots: true, 
      snapshots: true 
    });

    // Login
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1500);

    await page.fill('input[type="email"]', 'demo@bebelu.com');
    await page.fill('input[type="password"]', 'DemoPassword123!');
    await page.click('button[type="submit"]');
    
    await page.waitForURL('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    // Add child if needed
    const noChildrenState = await page.locator('text=Bine ai venit!').isVisible().catch(() => false);
    
    if (noChildrenState) {
      console.log('👶 Adding Demo Child');
      await page.click('button:has-text("Începe acum")');
      await page.waitForTimeout(1000);
      
      await page.fill('input[placeholder*="Maria"]', 'Copilul Demo');
      await page.click('button:has-text("👦 Băiat")');
      await page.waitForTimeout(500);
      await page.fill('input[type="date"]', '2023-06-15');
      
      await page.click('button:has-text("Salvează")');
      await page.waitForTimeout(1500);
    }

    // Open child drawer and go to measurements
    await page.locator('[role="button"]:has-text("👦")').first().click();
    await page.waitForTimeout(1000);
    
    console.log('📊 Navigating to Measurements');
    await page.click('button:has-text("Măsurări")');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(3000);

    console.log('📈 Measurements Chart Visible');
    await page.waitForTimeout(2500);

    // Go back to home
    await page.click('a[href="/"]');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);

    await context.tracing.stop({ 
      path: 'test-results/pwa-demo-quick.zip' 
    });

    console.log('✨ Quick demo recording complete!');
  });
});
