const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const fileUrl = 'file:///C:/AI_SOFTWARE/fanqie_clock_for_codex/index.html';

  // Capture console and errors
  page.on('console', msg => console.log('  CONSOLE:', msg.text()));
  page.on('pageerror', err => console.log('  PAGE ERROR:', err.message));

  await page.goto(fileUrl);
  await page.waitForSelector('#timer-display');
  await page.waitForTimeout(500);

  // Check if script loaded
  const scriptLoaded = await page.evaluate(() => typeof window.Timer !== 'undefined');
  console.log('Script loaded:', scriptLoaded);

  if (scriptLoaded) {
    // Check elements
    const elements = await page.evaluate(() => {
      return {
        startBtn: document.getElementById('start-btn') !== null,
        pauseBtn: document.getElementById('pause-btn') !== null,
        stopBtn: document.getElementById('stop-btn') !== null,
        settingsBtn: document.getElementById('settings-btn') !== null,
        muteBtn: document.getElementById('mute-btn') !== null,
        display: document.getElementById('timer-display').textContent
      };
    });
    console.log('Elements:', JSON.stringify(elements));

    // Check Timer.el references
    const elCheck = await page.evaluate(() => {
      return {
        hasEl: !!Timer.el,
        startBtnEl: !!Timer.el.startBtn,
        pauseBtnEl: !!Timer.el.pauseBtn,
        settingsBtnEl: !!Timer.el.settingsBtn,
        muteBtnEl: !!Timer.el.muteBtn,
        settingPomodoro: !!Timer.el.settingPomodoro,
        state: Timer.state,
        remaining: Timer.remaining
      };
    });
    console.log('Timer.el:', JSON.stringify(elCheck));

    // Try calling Timer.start() directly
    await page.evaluate(() => Timer.start());
    await page.waitForTimeout(500);
    const afterDirect = await page.evaluate(() => {
      return {
        state: Timer.state,
        display: document.getElementById('timer-display').textContent,
        startHidden: document.getElementById('start-btn').hasAttribute('hidden')
      };
    });
    console.log('After Timer.start():', JSON.stringify(afterDirect));
  }

  await browser.close();
})();
