const { chromium } = require('playwright');

const results = [];
let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    passed++;
    results.push('  PASS: ' + testName);
  } else {
    failed++;
    results.push('  FAIL: ' + testName);
  }
}

async function runTests() {
  console.log('============================================================');
  console.log('TEST & VERIFICATION REPORT: FEAT-006 Custom Duration Settings');
  console.log('============================================================');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const fileUrl = 'file:///C:/AI_SOFTWARE/fanqie_clock_for_codex/index.html';
  await page.goto(fileUrl);
  await page.waitForSelector('#timer-display');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#timer-display');
  await page.waitForTimeout(300);

  // ===== 1. SETTINGS UI TESTS =====
  console.log('\n[1/5] Settings UI Tests');

  // Settings button exists
  assert(await page.$eval('#settings-btn', el => !el.hasAttribute('hidden')), 'Settings button visible');

  // Open settings panel
  await page.evaluate(() => document.getElementById('settings-btn').click());
  await page.waitForTimeout(200);

  assert(await page.$eval('#settings-overlay', el => !el.hasAttribute('hidden')), 'Settings panel opens on click');

  // Default values in inputs
  const pomodoroVal = await page.$eval('#setting-pomodoro', el => el.value);
  assert(pomodoroVal === '25', 'Pomodoro input defaults to 25');

  const shortVal = await page.$eval('#setting-short-break', el => el.value);
  assert(shortVal === '5', 'Short break input defaults to 5');

  const longVal = await page.$eval('#setting-long-break', el => el.value);
  assert(longVal === '30', 'Long break input defaults to 30');

  // ===== 2. SAVE SETTINGS TESTS =====
  console.log('\n[2/5] Save Settings Tests');

  // Change pomodoro to 10
  await page.evaluate(() => {
    document.getElementById('setting-pomodoro').value = '10';
    document.getElementById('setting-short-break').value = '3';
    document.getElementById('setting-long-break').value = '15';
  });

  await page.evaluate(() => document.getElementById('setting-save').click());
  await page.waitForTimeout(200);

  assert(await page.$eval('#settings-overlay', el => el.hasAttribute('hidden')), 'Settings panel closes after save');

  // Verify in localStorage
  const saved = await page.evaluate(() => {
    var raw = localStorage.getItem('fanqie_settings');
    return raw ? JSON.parse(raw) : null;
  });
  assert(saved !== null, 'Settings saved to localStorage');
  assert(saved.pomodoro === 600, 'Pomodoro saved as 600 seconds (10 min)');
  assert(saved.shortBreak === 180, 'Short break saved as 180 seconds (3 min)');
  assert(saved.longBreak === 900, 'Long break saved as 900 seconds (15 min)');

  // Verify display updated
  const newDisplay = await page.$eval('#timer-display', el => el.textContent);
  assert(newDisplay === '10:00', 'Timer display updated to 10:00 after save');

  // ===== 3. PERSISTENCE TEST =====
  console.log('\n[3/5] Settings Persistence Tests');

  // Reload page and verify settings persist
  await page.reload();
  await page.waitForSelector('#timer-display');
  await page.waitForTimeout(300);

  const persistedDisplay = await page.$eval('#timer-display', el => el.textContent);
  assert(persistedDisplay === '10:00', 'Timer display persists 10:00 after reload');

  // Open settings and verify values
  await page.evaluate(() => document.getElementById('settings-btn').click());
  await page.waitForTimeout(200);

  const persistedPom = await page.$eval('#setting-pomodoro', el => el.value);
  assert(persistedPom === '10', 'Pomodoro input shows 10 after reload');

  const persistedShort = await page.$eval('#setting-short-break', el => el.value);
  assert(persistedShort === '3', 'Short break input shows 3 after reload');

  // ===== 4. RESET TEST =====
  console.log('\n[4/5] Reset Settings Tests');

  await page.evaluate(() => document.getElementById('setting-reset').click());
  await page.waitForTimeout(200);

  assert(await page.$eval('#settings-overlay', el => el.hasAttribute('hidden')), 'Settings panel closes after reset');

  const resetDisplay = await page.$eval('#timer-display', el => el.textContent);
  assert(resetDisplay === '25:00', 'Timer display resets to 25:00 after reset');

  const settingsCleared = await page.evaluate(() => localStorage.getItem('fanqie_settings'));
  assert(settingsCleared === null, 'Settings removed from localStorage after reset');

  // ===== 5. COUNTDOWN WITH CUSTOM DURATION =====
  console.log('\n[5/5] Countdown with Custom Duration Tests');

  // Set custom duration to 1 minute for quick test
  await page.evaluate(() => document.getElementById('settings-btn').click());
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    document.getElementById('setting-pomodoro').value = '1';
    document.getElementById('setting-short-break').value = '1';
    document.getElementById('setting-long-break').value = '1';
    document.getElementById('setting-save').click();
  });
  await page.waitForTimeout(300);

  const customDisplay = await page.$eval('#timer-display', el => el.textContent);
  assert(customDisplay === '01:00', 'Timer shows 01:00 with custom 1-min setting');

  // Start and verify countdown works with custom duration
  await page.evaluate(() => document.getElementById('start-btn').click());
  await page.waitForTimeout(2000);

  const after2s = await page.$eval('#timer-display', el => el.textContent);
  assert(after2s === '00:58', 'Timer counts down from custom 01:00 (got ' + after2s + ')');

  // Stop and reset
  await page.evaluate(() => document.getElementById('stop-btn').click());
  await page.waitForTimeout(200);

  const afterStop = await page.$eval('#timer-display', el => el.textContent);
  assert(afterStop === '01:00', 'Timer resets to custom 01:00 after stop');

  await browser.close();

  // ===== SUMMARY =====
  console.log('\n============================================================');
  console.log('TEST SUMMARY');
  console.log('============================================================');
  console.log(results.join('\n'));
  console.log('\nTotal: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
  console.log('Verdict: ' + (failed === 0 ? 'ALL TESTS PASSED' : failed + ' TESTS FAILED'));
  console.log('============================================================');
}

runTests().catch(err => {
  console.error('Test execution error:', err.message);
  process.exit(1);
});
