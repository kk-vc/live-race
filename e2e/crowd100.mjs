// 競馬の100名ケースの確認スクリプト
import { chromium } from 'playwright';

const errors = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto('http://localhost:5173/live-race/');
await page.waitForSelector('#roster-input');

const names100 = Array.from({ length: 100 }, (_, i) => `参加者${String(i + 1).padStart(3, '0')}`).join('\n');
await page.fill('#roster-input', names100);
const count = await page.textContent('#roster-count');
const startDisabled = await page.isDisabled('#btn-start');
console.log('100名 count:', count, 'startDisabled:', startDisabled);
await page.click('#btn-start');
await page.waitForTimeout(2200);
await page.screenshot({ path: '/tmp/crowd100-intro.png' });
await page.waitForTimeout(6000);
await page.screenshot({ path: '/tmp/crowd100-race.png' });
await page.waitForSelector('#result-overlay:not(.hidden)', { timeout: 60000 });
console.log('keiba100 WINNER:', await page.textContent('#winner-name'));

console.log('CONSOLE_ERRORS:', errors.length ? errors : 'none');
await browser.close();
