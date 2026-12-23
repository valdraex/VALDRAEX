import {defineConfig} from '@playwright/test';

const port = process.env.VX_TEST_PORT || '4198';
const baseURL = 'http://127.0.0.1:' + port;
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  outputDir: 'test-results/valdraex-ui',
  reporter: 'list',
  webServer: process.env.VX_EXTERNAL_SERVER ? undefined : {
    command: process.env.VX_NEXT ? 'pnpm start --hostname 127.0.0.1' : 'node serve.mjs',
    env: { PORT: port },
    url: baseURL + '/os/index.html',
    reuseExistingServer: false,
  },
  use: {
    baseURL,
    ...(process.env.BROWSER_PATH
      ? {launchOptions: {executablePath: process.env.BROWSER_PATH}}
      : process.platform === 'win32' ? {channel: 'msedge'} : {}),
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
  },
});
