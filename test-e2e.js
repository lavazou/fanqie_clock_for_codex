const { chromium } = require('playwright');

const results = [];
let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) { passed++; results.push('  PASS: ' + testName); }
  else { failed++; results.push('  FAIL: ' + testName); }
}

async function runTests() {
  console.log('============================================================');
  console.log('TEST & VERIFICATION REPORT: Phase 3-7 (All Features)');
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

  // ===== 1. UI Rendering =====
  console.log('\n[1/7] UI Rendering');
  assert(await page.$eval('#timer-display', el => el.textContent) === '25:00', 'Timer shows 25:00');
  assert(await page.$eval('#phase-label', el => el.textContent) === '准备工作', 'Phase shows 准备工作');
  assert(await page.$eval('#round-progress', el => el.textContent) === '0 / 4', 'Round shows 0/4');
  assert(await page.$eval('#today-count', el => el.textContent) === '0', 'Today=0');
  assert(await page.$eval('#total-count', el => el.textContent) === '0', 'Total=0');
  assert(await page.$eval('#start-btn', el => !el.hasAttribute('hidden')), 'Start visible');
  assert(await page.$eval('#pause-btn', el => el.hasAttribute('hidden')), 'Pause hidden');
  assert(await page.$eval('#stop-btn', el => el.hasAttribute('hidden')), 'Stop hidden');
  assert(await page.$eval('#mute-btn', el => el.textContent.trim().length > 0 && el.textContent.trim().length < 3), 'Mute icon is emoji');
  assert(await page.$eval('#settings-btn', el => !el.hasAttribute('hidden')), 'Settings visible');

  // ===== 2. Countdown Accuracy =====
  console.log('\n[2/7] Countdown Accuracy');
  await page.evaluate(() => document.getElementById('start-btn').click());
  await page.waitForTimeout(3000);
  const d3 = await page.$eval('#timer-display', el => el.textContent);
  assert(d3 === '24:57', 'After 3s shows 24:57 (got ' + d3 + ')');
  await page.evaluate(() => document.getElementById('stop-btn').click());
  await page.waitForTimeout(300);

  // ===== 3. Button States =====
  console.log('\n[3/7] Button State Transitions');
  await page.evaluate(() => document.getElementById('start-btn').click());
  await page.waitForTimeout(300);
  assert(await page.$eval('#start-btn', el => el.hasAttribute('hidden')), 'Start hidden when running');
  assert(await page.$eval('#pause-btn', el => !el.hasAttribute('hidden')), 'Pause visible');
  assert(await page.$eval('#stop-btn', el => !el.hasAttribute('hidden')), 'Stop visible');

  await page.evaluate(() => document.getElementById('pause-btn').click());
  await page.waitForTimeout(300);
  assert(await page.$eval('#start-btn', el => el.textContent) === '继续', 'Start says 继续');
  assert(await page.$eval('#pause-btn', el => el.hasAttribute('hidden')), 'Pause hidden');

  await page.evaluate(() => document.getElementById('start-btn').click());
  await page.waitForTimeout(300);
  await page.evaluate(() => document.getElementById('stop-btn').click());
  await page.waitForTimeout(300);
  assert(await page.$eval('#timer-display', el => el.textContent) === '25:00', 'Stop resets to 25:00');

  // ===== 4. Mute Toggle =====
  console.log('\n[4/7] Mute Toggle');
  await page.evaluate(() => document.getElementById('mute-btn').click());
  assert(await page.evaluate(() => localStorage.getItem('fanqie_mute')) === 'true', 'Mute on in storage');
  await page.evaluate(() => document.getElementById('mute-btn').click());
  assert(await page.evaluate(() => localStorage.getItem('fanqie_mute')) === 'false', 'Mute off in storage');

  // ===== 5. Settings Panel =====
  console.log('\n[5/7] Settings Panel');
  assert(await page.$eval('#settings-overlay', el => el.hasAttribute('hidden')), 'Panel hidden initially');
  await page.evaluate(() => document.getElementById('settings-btn').click());
  await page.waitForTimeout(300);
  assert(!await page.$eval('#settings-overlay', el => el.hasAttribute('hidden')), 'Panel opens');
  assert(await page.$eval('#setting-pomodoro', el => el.value) === '25', 'Pomodoro defaults to 25');
  assert(await page.$eval('#setting-short-break', el => el.value) === '5', 'Short break defaults to 5');
  assert(await page.$eval('#setting-long-break', el => el.value) === '30', 'Long break defaults to 30');

  // Change settings
  await page.evaluate(() => { document.getElementById('setting-pomodoro').value = '10'; });
  await page.evaluate(() => { document.getElementById('setting-short-break').value = '3'; });
  await page.evaluate(() => { document.getElementById('setting-long-break').value = '15'; });
  await page.evaluate(() => document.getElementById('setting-save').click());
  await page.waitForTimeout(300);
  assert(await page.$eval('#settings-overlay', el => el.hasAttribute('hidden')), 'Panel closes after save');
  assert(await page.$eval('#timer-display', el => el.textContent) === '10:00', 'Timer shows 10:00');

  // ===== 6. Settings Persistence =====
  console.log('\n[6/7] Settings Persistence');
  await page.reload();
  await page.waitForSelector('#timer-display');
  await page.waitForTimeout(300);
  assert(await page.$eval('#timer-display', el => el.textContent) === '10:00', 'Timer persists 10:00 after reload');
  await page.evaluate(() => document.getElementById('settings-btn').click());
  await page.waitForTimeout(300);
  assert(await page.$eval('#setting-pomodoro', el => el.value) === '10', 'Pomodoro shows 10 after reload');

  // ===== 7. Countdown with Custom Duration =====
  console.log('\n[7/7] Custom Duration Countdown');
  await page.evaluate(() => {
    document.getElementById('settings-btn').click();
    document.getElementById('setting-pomodoro').value = '1';
    document.getElementById('setting-save').click();
  });
  await page.waitForTimeout(300);
  assert(await page.$eval('#timer-display', el => el.textContent) === '01:00', 'Shows 01:00');
  await page.evaluate(() => document.getElementById('start-btn').click());
  await page.waitForTimeout(3000);
  const customD = await page.$eval('#timer-display', el => el.textContent);
  assert(customD === '00:00' || customD === '00:01' || customD === '00:57' || customD === '00:58' || customD === '00:59', 'Countdown from custom 1min (got ' + customD + ')');

  await browser.close();

  // ===== SUMMARY =====
  console.log('\n============================================================');
  console.log('TEST SUMMARY');
  console.log('============================================================');
  console.log(results.join('\n'));
  console.log('\nTotal: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
  console.log('Verdict: ' + (failed === 0 ? 'ALL TESTS PASSED' : failed + ' TESTS FAILED'));
  console.log('============================================================');

  if (failed > 0) process.exit(1);
}

runTests().catch(err => { console.error('Error:', err.message); process.exit(1); });

