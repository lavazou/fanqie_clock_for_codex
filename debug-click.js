const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  // Capture console logs
  page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));

  const fileUrl = 'file:///C:/AI_SOFTWARE/fanqie_clock_for_codex/index.html';
  await page.goto(fileUrl);
  await page.waitForSelector('#timer-display');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#timer-display');
  await page.waitForTimeout(500);

  // Check if Timer.init actually ran
  const initCheck = await page.evaluate(() => {
    return {
      timerExists: typeof Timer !== 'undefined',
      hasElements: Timer && Timer.el && !!Timer.el.startBtn,
      state: Timer ? Timer.state : 'N/A',
      remaining: Timer ? Timer.remaining : 'N/A',
      intervalId: Timer ? Timer.intervalId : 'N/A'
    };
  });
  console.log('Init check:', JSON.stringify(initCheck));

  // Try actual Playwright click (simulates real user click)
  console.log('--- Attempting page.click() ---');
  await page.click('#start-btn');
  await page.waitForTimeout(500);

  const afterClick = await page.evaluate(() => {
    return JSON.stringify({
      state: Timer.state,
      display: document.getElementById('timer-display').textContent,
      startHidden: document.getElementById('start-btn').hasAttribute('hidden'),
      pauseVisible: !document.getElementById('pause-btn').hasAttribute('hidden'),
      phaseLabel: document.getElementById('phase-label').textContent
    });
  });
  console.log('After page.click:', afterClick);

  // Take screenshot
  await page.screenshot({ path: 'C:/AI_SOFTWARE/fanqie_clock_for_codex/debug-click.png' });
  console.log('Screenshot taken: debug-click.png');

  await browser.close();
})();
