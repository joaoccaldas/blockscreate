import { chromium } from 'playwright';
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto('http://127.0.0.1:8080');
  await page.locator('#playBtn').click();
  await page.locator('#introNext').click();
  await page.locator('#introNext').click();
  await page.locator('#introNext').click();
  await page.locator('#threadStartBtn').click();
  await page.locator('#eraIntroGo').click();
  await page.waitForTimeout(500);
  
  // Open pause menu
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  
  await page.screenshot({ path: '../pause-menu-minimal.png' });
  await browser.close();
})();
