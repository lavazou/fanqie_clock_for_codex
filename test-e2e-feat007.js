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
  console.log('TEST & VERIFICATION REPORT: FEAT-007 Task Tags (datalist UI)');
  console.log('============================================================');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  const fileUrl = 'file:///C:/AI_SOFTWARE/fanqie_clock_for_codex/index.html';
  await page.goto(fileUrl);
  await page.waitForSelector('#timer-display');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#timer-display');
  await page.waitForTimeout(500);

  // ===== 1. Task UI Rendering =====
  console.log('\n[1/8] Task UI Rendering');
  assert(await page.$('#task-select') !== null, 'Task select input exists');
  assert(await page.$('#task-datalist') !== null, 'Datalist exists');
  assert(await page.$('#task-clear-btn') !== null, 'Clear button exists');
  assert(await page.$('#task-current') !== null, 'Current task display exists');
  assert(await page.$eval('#task-current', el => el.textContent) === '未选择', 'Default says 未选择');
  assert(await page.$('.task-section') !== null, 'Task section visible');

  // ===== 2. Add/Select Task =====
  console.log('\n[2/8] Select Task via Input');
  await page.fill('#task-select', 'Coding');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert(await page.$eval('#task-select', el => el.value) === 'Coding', 'Input shows Coding');
  assert(await page.$eval('#task-current', el => el.textContent) === 'Coding', 'Current shows Coding');
  const storedTasks = await page.evaluate(() => localStorage.getItem('fanqie_tasks'));
  const parsedTasks = JSON.parse(storedTasks);
  assert(parsedTasks.includes('Coding'), 'Coding saved to tasks');

  // Add second task
  await page.fill('#task-select', 'Reading');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  const parsedTasks2 = JSON.parse(await page.evaluate(() => localStorage.getItem('fanqie_tasks')));
  assert(parsedTasks2.length === 2, 'Two tasks stored');
  assert(await page.$eval('#task-current', el => el.textContent) === 'Reading', 'Current shows Reading');

  // ===== 3. Datalist shows options =====
  console.log('\n[3/8] Datalist Options');
  await page.click('#task-select');
  await page.waitForTimeout(200);
  const options = await page.$$('#task-datalist option');
  assert(options.length === 2, 'Two datalist options (got ' + options.length + ')');
  const opt1 = await page.$eval('#task-datalist option:first-child', el => el.value);
  assert(opt1 === 'Coding', 'First option is Coding (got ' + opt1 + ')');

  // ===== 4. Select from existing task =====
  console.log('\n[4/8] Select Existing Task');
  await page.fill('#task-select', 'Coding');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert(await page.$eval('#task-current', el => el.textContent) === 'Coding', 'Switched to Coding');

  // ===== 5. Clear Task =====
  console.log('\n[5/8] Clear Task');
  await page.click('#task-clear-btn');
  await page.waitForTimeout(300);
  assert(await page.$eval('#task-select', el => el.value) === '', 'Input cleared');
  assert(await page.$eval('#task-current', el => el.textContent) === '未选择', 'Current reset to 未选择');

  // ===== 6. Task Persistence =====
  console.log('\n[6/8] Task Persistence');
  const storedBeforeReload = await page.evaluate(() => localStorage.getItem('fanqie_tasks'));
  assert(JSON.parse(storedBeforeReload).length === 2, 'Two tasks before reload');

  await page.reload();
  await page.waitForSelector('#timer-display');
  await page.waitForTimeout(500);
  const storedAfterReload = await page.evaluate(() => localStorage.getItem('fanqie_tasks'));
  assert(JSON.parse(storedAfterReload).length === 2, 'Two tasks after reload');
  const optionsAfterReload = await page.$$('#task-datalist option');
  assert(optionsAfterReload.length === 2, 'Datalist persists after reload');

  // ===== 7. Task History Recording =====
  console.log('\n[7/8] Task History Recording');
  // Select Coding
  await page.fill('#task-select', 'Coding');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert(await page.$eval('#task-current', el => el.textContent) === 'Coding', 'Coding selected');

  // Set 1-min pomodoro
  await page.click('#settings-btn');
  await page.waitForTimeout(200);
  await page.fill('#setting-pomodoro', '1');
  await page.click('#setting-save');
  await page.waitForTimeout(300);

  // Fast-forward timer
  await page.evaluate(() => {
    window.Timer.state = 'pomodoro';
    window.Timer.selectedTask = 'Coding';
    window.Timer.remaining = 0;
    window.Timer.onTimeUp();
  });
  await page.waitForTimeout(2500);

  const taskHist = await page.evaluate(() => localStorage.getItem('fanqie_task_history'));
  console.log('Task history raw:', taskHist);
  assert(taskHist !== null, 'Task history stored');
  const parsedHist = JSON.parse(taskHist);
  assert(parsedHist.hasOwnProperty('Coding'), 'Coding key in history');
  const today = new Date().toISOString().slice(0, 10);
  assert(parsedHist['Coding'][today] === 1, 'Coding today count is 1');

  // ===== 8. History Grouped by Task =====
  console.log('\n[8/8] History Grouped by Task');
  const taskHeaders = await page.$$('.history-task-header');
  assert(taskHeaders.length >= 1, 'At least one task header in history (got ' + taskHeaders.length + ')');
  const headerText = await page.$eval('.history-task-header', el => el.textContent);
  assert(headerText.includes('Coding'), 'History header includes Coding');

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
