const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const fileUrl = 'file:///C:/AI_SOFTWARE/fanqie_clock_for_codex/index.html';

  page.on('console', msg => console.log('  BROWSER:', msg.text()));
  page.on('pageerror', err => console.log('  PAGE ERROR:', err.message));

  await page.goto(fileUrl);
  await page.waitForSelector('#timer-display');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#timer-display');
  await page.waitForTimeout(500);

  // Screenshot
  await page.screenshot({ path: 'C:\\AI_SOFTWARE\\fanqie_clock_for_codex\\debug-initial.png' });
  console.log('Screenshot taken: debug-initial.png');

  // Check Timer
  const timerOk = await page.evaluate(() => typeof window.Timer !== 'undefined');
  console.log('Timer exists:', timerOk);

  if (timerOk) {
    const state = await page.evaluate(() => JSON.stringify({
      state: Timer.state,
      remaining: Timer.remaining,
      hasStartBtn: !!Timer.el.startBtn,
      hasSettingsBtn: !!Timer.el.settingsBtn
    }));
    console.log('Timer state:', state);
  }

  // Try clicking start
  console.log('--- Clicking start ---');
  await page.evaluate(() => Timer.el.startBtn.click());
  await page.waitForTimeout(500);

  const afterStart = await page.evaluate(() => JSON.stringify({
    state: Timer.state,
    display: document.getElementById('timer-display').textContent,
    startHidden: document.getElementById('start-btn').hasAttribute('hidden'),
    pauseVisible: !document.getElementById('pause-btn').hasAttribute('hidden')
  }));
  console.log('After start:', afterStart);

  // Screenshot after click
  await page.screenshot({ path: 'C:\\AI_SOFTWARE\\fanqie_clock_for_codex\\debug-after-start.png' });
  console.log('Screenshot taken: debug-after-start.png');

  await browser.close();
})();
