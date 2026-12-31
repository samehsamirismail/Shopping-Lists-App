import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173', trace: 'retain-on-failure', locale: 'en-GB', timezoneId: 'Asia/Riyadh',
    // Set CHROME_PATH to use a browser that is already installed.
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'phone', testMatch: 'app.spec.ts', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', testMatch: 'app.spec.ts', use: { ...devices['Desktop Chrome'] } },
    { name: 'screenshots', testMatch: 'screenshots.ts', use: { ...devices['Desktop Chrome'] } },
  ],
})
