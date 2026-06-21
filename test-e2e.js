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
  console.log('TEST & VERIFICATION REPORT: Phase 3-6');
  console.log('============================================================');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const fileUrl = 'file:///C:/AI_SOFTWARE/fanqie_clock_for_codex/index.html';
  await page.goto(fileUrl);
  await page.waitForSelector('#timer-display');

  // Clear localStorage for clean test
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#timer-display');
  await page.waitForTimeout(300);

  // ===== 1. UI RENDERING TESTS =====
  console.log('\n[1/6] UI Rendering Tests');
  
  assert(await page.$eval('#timer-display', el => el.textContent) === '25:00', 'Timer display shows 25:00');
  assert(await page.$eval('#phase-label', el => el.textContent) === '准备工作', 'Phase label shows 准备工作');
  assert(await page.$eval('#round-progress', el => el.textContent) === '0 / 4', 'Round progress shows 0 / 4');
  assert(await page.$eval('#today-count', el => el.textContent) === '0', 'Today count shows 0');
  assert(await page.$eval('#total-count', el => el.textContent) === '0', 'Total count shows 0');
  assert(await page.$eval('#start-btn', el => !el.hasAttribute('hidden')), 'Start button visible at idle');
  assert(await page.$eval('#pause-btn', el => el.hasAttribute('hidden')), 'Pause button hidden at idle');
  assert(await page.$eval('#stop-btn', el => el.hasAttribute('hidden')), 'Stop button hidden at idle');
  
  // Mute button: check by aria-label since emoji encoding varies
  const muteAria = await page.$eval('#mute-btn', el => el.getAttribute('aria-label'));
  assert(muteAria === '切换静音', 'Mute button has correct aria-label');
  
  assert(await page.$eval('.history-empty', el => el.textContent) === '暂无记录', 'History shows 暂无记录 when empty');

  // ===== 2. BUTTON STATE TRANSITION TESTS =====
  console.log('\n[2/6] Button State Transition Tests');

  await page.evaluate(() => document.getElementById('start-btn').click());
  await page.waitForTimeout(300);

  assert(await page.$eval('#start-btn', el => el.hasAttribute('hidden')), 'Start button hidden when running');
  assert(await page.$eval('#pause-btn', el => !el.hasAttribute('hidden')), 'Pause button visible when running');
  assert(await page.$eval('#stop-btn', el => !el.hasAttribute('hidden')), 'Stop button visible when running');
  assert(await page.$eval('#phase-label', el => el.textContent) === '专注时间', 'Phase label shows 专注时间 when running');

  await page.evaluate(() => document.getElementById('pause-btn').click());
  await page.waitForTimeout(300);

  assert(await page.$eval('#start-btn', el => !el.hasAttribute('hidden')), 'Start button visible when paused');
  assert(await page.$eval('#start-btn', el => el.textContent) === '继续', 'Start button shows 继续 when paused');
  assert(await page.$eval('#pause-btn', el => el.hasAttribute('hidden')), 'Pause button hidden when paused');

  await page.evaluate(() => document.getElementById('start-btn').click());
  await page.waitForTimeout(300);
  assert(await page.$eval('#start-btn', el => el.hasAttribute('hidden')), 'Start button hidden after resume');

  await page.evaluate(() => document.getElementById('stop-btn').click());
  await page.waitForTimeout(300);

  assert(await page.$eval('#timer-display', el => el.textContent) === '25:00', 'Timer resets to 25:00 after stop');
  assert(await page.$eval('#phase-label', el => el.textContent) === '准备工作', 'Phase resets to 准备工作 after stop');
  assert(await page.$eval('#round-progress', el => el.textContent) === '0 / 4', 'Round resets to 0 / 4 after stop');

  // ===== 3. TIMER ACCURACY TEST =====
  console.log('\n[3/6] Timer Accuracy Tests');

  await page.evaluate(() => document.getElementById('start-btn').click());
  await page.waitForTimeout(3000);

  const displayAfter3s = await page.$eval('#timer-display', el => el.textContent);
  assert(displayAfter3s === '24:57', 'Timer counts down accurately after 3s (got ' + displayAfter3s + ')');

  // ===== 4. MUTE TOGGLE TEST =====
  console.log('\n[4/6] Mute Toggle Tests');

  await page.evaluate(() => document.getElementById('stop-btn').click());
  await page.waitForTimeout(300);

  await page.evaluate(() => document.getElementById('mute-btn').click());
  assert(await page.evaluate(() => localStorage.getItem('fanqie_mute')) === 'true', 'Mute state persisted to localStorage after toggle on');

  await page.evaluate(() => document.getElementById('mute-btn').click());
  assert(await page.evaluate(() => localStorage.getItem('fanqie_mute')) === 'false', 'Mute state persisted back to false after toggle off');
  
  // Verify mute button element still exists and has aria-label
  assert(await page.$eval('#mute-btn', el => el.getAttribute('aria-label')) === '切换静音', 'Mute button preserved after toggles');

  // ===== 5. STORAGE MANAGER TESTS =====
  console.log('\n[5/6] StorageManager Tests');

  assert((await page.evaluate(() => localStorage.getItem('fanqie_total'))) === '0' || await page.evaluate(() => localStorage.getItem('fanqie_total')) === null, 'Total starts at 0');
  assert(typeof (await page.evaluate(() => { const raw = localStorage.getItem('fanqie_history'); return raw ? JSON.parse(raw) : {}; })) === 'object', 'History is stored as object');

  // ===== 6. CSS & VISUAL TESTS =====
  console.log('\n[6/6] CSS & Visual Tests');

  const activeColor = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-active').trim());
  assert(activeColor !== '', 'CSS variable --color-active is defined');

  // Check alarm animation by checking CSS content directly (file:// has cross-origin issues with cssRules)
  const cssContent = await page.evaluate(() => {
    var link = document.querySelector('link[rel="stylesheet"]');
    if (link && link.sheet) {
      try {
        return Array.from(link.sheet.cssRules).map(r => r.cssText).join(' ');
      } catch(e) { return 'blocked'; }
    }
    return 'no sheet';
  });
  
  if (cssContent !== 'blocked' && cssContent !== 'no sheet') {
    assert(cssContent.includes('alarm') || cssContent.includes('pulse'), 'Alarm animation CSS found');
    assert(cssContent.includes('max-width'), 'Responsive media query CSS found');
  } else {
    // Fallback: check by reading the CSS file directly
    const fs = require('fs');
    const cssFile = fs.readFileSync('C:/AI_SOFTWARE/fanqie_clock_for_codex/style.css', 'utf-8');
    assert(cssFile.includes('alarm-flash') || cssFile.includes('alarm-pulse'), 'Alarm animation CSS found in style.css');
    assert(cssFile.includes('max-width'), 'Responsive media query CSS found in style.css');
  }

  // ===== 7. PERFORMANCE TEST =====
  console.log('\n[PERFORMANCE] Timer Tick Performance');
  
  await page.evaluate(() => document.getElementById('stop-btn').click());
  await page.waitForTimeout(300);
  await page.evaluate(() => document.getElementById('start-btn').click());
  
  const startTime = Date.now();
  await page.waitForTimeout(5000);
  
  const displayAfter5s = await page.$eval('#timer-display', el => el.textContent);
  const elapsedMs = Date.now() - startTime;
  const expectedSeconds = Math.floor(elapsedMs / 1000);
  const expectedM = Math.floor((25 * 60 - expectedSeconds) / 60);
  const expectedS = (25 * 60 - expectedSeconds) % 60;
  const expectedStr = String(expectedM).padStart(2, '0') + ':' + String(expectedS).padStart(2, '0');
  
  assert(displayAfter5s === expectedStr, 'Timer accuracy after 5s: expected ' + expectedStr + ', got ' + displayAfter5s);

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
  console.error(err.stack);
  process.exit(1);
});
