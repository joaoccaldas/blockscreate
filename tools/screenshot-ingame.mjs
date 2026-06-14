import { chromium } from 'playwright';
const port = 8766;
import { spawn } from 'node:child_process';
const server = spawn('python3', ['-m', 'http.server', String(port)], { stdio: 'ignore' });
setTimeout(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}`);
  await page.waitForTimeout(1000);
  await page.click('#playBtn');
  await page.waitForTimeout(1000);
  await page.click('#introNext');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: '/Users/joao/.gemini/antigravity/brain/04fb3e8a-89e7-4b1b-9544-ef65780c5a76/ingame-ui-glass.png' });
  
  // also open inventory to screenshot the grid and frosted glass
  await page.keyboard.press('e');
  await page.waitForTimeout(500);
  await page.screenshot({ path: '/Users/joao/.gemini/antigravity/brain/04fb3e8a-89e7-4b1b-9544-ef65780c5a76/inventory-glass.png' });

  await browser.close();
  server.kill();
}, 500);
