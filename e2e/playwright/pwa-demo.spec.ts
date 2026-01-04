import { test, devices } from '@playwright/test';
test.use({ ...devices['iPhone 12'] });

test.describe('Bebelul Meu - PWA Demo Video (Mobile)', () => {
  // Set mobile viewport for all tests in this suite

  test('demo video walkthrough - mobile', async ({ page, context }) => {
    // Start video recording
    context.tracing.start({ 
      screenshots: true, 
      snapshots: true,
      sources: true 
    });

    // 1. Open the app
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForLoadState('domcontentloaded');
    
    // Pause to show landing page
    console.log('📱 Landing Page');
    await page.waitForTimeout(3000);

    // 2. Navigate to login
    await page.click('a:has-text("Autentificare")');
    await page.waitForLoadState('domcontentloaded');
    
    console.log('🔑 Login Page');
    await page.waitForTimeout(2000);

    // 3. Log in as demo user
    await page.fill('input[type="email"]', 'demo@bebelu.com');
    await page.fill('input[type="password"]', 'DemoPassword123!');
    await page.click('button:has-text("Autentificare")');
    
    await page.waitForURL('/', { waitUntil: 'networkidle' });
    await page.waitForLoadState('domcontentloaded');
    
    console.log('✅ Logged In');
    await page.waitForTimeout(2000);

    // 4. Navigate to Measurements page and create a new item
    await page.click('a[href="/measurements"]');
    await page.waitForLoadState('domcontentloaded');
    
    console.log('📊 Measurements Page');
    await page.waitForTimeout(2000);

    // Click add button
    await page.click('button:has-text("Măsurări")');
    await page.waitForTimeout(1000);

    // Select a measurement type (Height)
    await page.click('button:has-text("Înălțime")');
    await page.waitForTimeout(1000);

    // Modal should be open - fill form
    await page.fill('input[placeholder*="Ex: 70"]', '72');
    await page.fill('input[type="date"]', '2024-01-04');
    await page.fill('textarea[placeholder*="Ex: măsurare"]', 'Demo measurement for video');
    
    console.log('📝 Created Measurement');
    await page.waitForTimeout(1500);

    // Save measurement
    await page.click('button:has-text("Salvează")');
    await page.waitForTimeout(2000);

    // 5. Navigate to different sections to showcase app
    // Go to Diapers
    await page.click('a[href="/diapers"]');
    await page.waitForLoadState('domcontentloaded');
    
    console.log('🧷 Diapers Page');
    await page.waitForTimeout(2000);

    // Go to Sleep tracking
    await page.click('a[href="/sleep"]');
    await page.waitForLoadState('domcontentloaded');
    
    console.log('😴 Sleep Tracking Page');
    await page.waitForTimeout(2000);

    // Go to Teething
    await page.click('a[href="/teething"]');
    await page.waitForLoadState('domcontentloaded');
    
    console.log('🦷 Teething Page');
    await page.waitForTimeout(2000);

    // Go to Development
    await page.click('a[href="/development"]');
    await page.waitForLoadState('domcontentloaded');
    
    console.log('🧠 Development Page');
    await page.waitForTimeout(2000);

    // 6. Show Google Drive sync badge
    await page.click('.user-avatar-btn');
    await page.waitForTimeout(1000);
    
    console.log('☁️ Google Drive Status');
    await page.waitForTimeout(2000);

    // Close menu
    await page.click('body'); // Click outside to close
    await page.waitForTimeout(1000);

    // 7. Navigate back to dashboard
    await page.click('a[href="/"]');
    await page.waitForLoadState('domcontentloaded');
    
    console.log('🏠 Dashboard');
    await page.waitForTimeout(3000);

    // Stop tracing and save
    await context.tracing.stop({ 
      path: 'trace.zip' 
    });

    console.log('✨ Demo video recording complete!');
  });

  test('quick demo - measurements and sync', async ({ page, context }) => {
    // Mobile viewport already set via test.use()
    
    // Start video recording for this variation
    context.tracing.start({ 
      screenshots: true, 
      snapshots: true 
    });

    // Visit app
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);

    // Go to measurements
    await page.click('a[href="/measurements"]');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);

    // Show add measurement flow
    await page.click('button:has-text("Măsurări")');
    await page.waitForTimeout(1500);

    // Select weight
    await page.click('button:has-text("Greutate")');
    await page.waitForTimeout(1000);

    // Fill form
    await page.fill('input[placeholder*="Ex: 8"]', '8.5');
    await page.fill('textarea', 'Quick demo entry');
    
    await page.waitForTimeout(1500);

    // Save
    await page.click('button:has-text("Salvează")');
    await page.waitForTimeout(2000);

    // Show measurements list
    console.log('📋 Measurements List Visible');
    await page.waitForTimeout(2000);

    // Go back to home
    await page.click('button:has-text("Înapoi")');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);

    await context.tracing.stop({ 
      path: 'trace-measurements.zip' 
    });

    console.log('✨ Quick demo recording complete!');
  });
});
