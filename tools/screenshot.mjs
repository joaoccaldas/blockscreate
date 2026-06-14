import { chromium } from 'playwright';
const port = 8765;
import { spawn } from 'node:child_process';
const server = spawn('python3', ['-m', 'http.server', String(port)], { stdio: 'ignore' });
setTimeout(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}`);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'landing-new.png' });
  await browser.close();
  server.kill();
}, 500);
