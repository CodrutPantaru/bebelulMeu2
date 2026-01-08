import { defineConfig, devices } from '@playwright/test';

const slowMoEnv = 500;

export default defineConfig({
  testDir: './e2e/playwright',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'on',  // Always record video for demo purposes
    launchOptions: {
      slowMo: Number.isFinite(slowMoEnv) ? slowMoEnv : 0,
    },
  },

  projects: [
    {
      name: 'chromium-mobile',
      use: { 
        ...devices['Pixel 5'],  // Mobile viewport
        video: 'on',
      },
    },
    {
      name: 'webkit-iphone',
      use: { 
        ...devices['iPhone 12'],  // iPhone viewport
        video: 'on',
      },
    },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: {
    command: 'npm run start',
    url: 'http://localhost:4200',
    reuseExistingServer: !process.env.CI,
  },
});
