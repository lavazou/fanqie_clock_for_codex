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
  console.log('TEST & VERIFICATION REPORT: FEAT-007 Custom Dropdown');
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

  // ===== 1. UI Rendering =====
  console.log('\n[1/7] UI Rendering');
  assert(await page.$('#task-select') !== null, 'Task select input exists');
  assert(await page.$('#task-dropdown') !== null, 'Custom dropdown UL exists');
  assert(await page.$('#task-clear-btn') !== null, 'Clear button exists');
  assert(await page.$('.task-section') !== null, 'Task section visible');
  assert(await page.$('.task-selector') !== null, 'Selector wrapper exists');

  // ===== 2. Add/Select Task =====
  console.log('\n[2/7] Select Task via Input');
  await page.fill('#task-select', 'Coding');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert(await page.$eval('#task-select', el => el.value) === 'Coding', 'Input shows Coding');
  const storedTasks = await page.evaluate(() => localStorage.getItem('fanqie_tasks'));
  const parsedTasks = JSON.parse(storedTasks);
  assert(parsedTasks.includes('Coding'), 'Coding saved to tasks');

  // Add second task
  await page.fill('#task-select', 'Reading');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  const parsedTasks2 = JSON.parse(await page.evaluate(() => localStorage.getItem('fanqie_tasks')));
  assert(parsedTasks2.length === 2, 'Two tasks stored');
  assert(await page.$eval('#task-select', el => el.value) === 'Reading', 'Current shows Reading');

  // ===== 3. Dropdown shows all options on focus =====
  console.log('\n[3/7] Dropdown Shows All Options');
  await page.click('#task-select');
  await page.waitForTimeout(300);
  const options = await page.$$('#task-dropdown li');
  assert(options.length === 2, 'Two dropdown items (got ' + options.length + ')');
  const opt1 = await page.$eval('#task-dropdown li:first-child', el => el.textContent);
  assert(opt1 === 'Coding', 'First option is Coding (got ' + opt1 + ')');

  // ===== 4. Dropdown Filters on Input =====
  console.log('\n[4/7] Dropdown Filters on Input');
  await page.fill('#task-select', 'Cod');
  await page.waitForTimeout(300);
  const filteredOptions = await page.$$('#task-dropdown li');
  assert(filteredOptions.length === 1, 'One filtered option (got ' + filteredOptions.length + ')');
  assert(await page.$eval('#task-dropdown li', el => el.textContent) === 'Coding', 'Filtered option is Coding');

  // ===== 5. Select from Dropdown =====
  console.log('\n[5/7] Select from Dropdown');
  await page.fill('#task-select', ''); // Clear input to show all
  await page.click('#task-select');
  await page.waitForTimeout(300);
  // Click the second item
  await page.click('#task-dropdown li:nth-child(2)');
  await page.waitForTimeout(300);
  assert(await page.$eval('#task-select', el => el.value) === 'Reading', 'Selected Reading from dropdown');
  const dropdownVisible = await page.$eval('#task-dropdown', el => el.classList.contains('show'));
  assert(!dropdownVisible, 'Dropdown closed after selection');

  // ===== 6. Clear Task =====
  console.log('\n[6/7] Clear Task');
  await page.click('#task-clear-btn');
  await page.waitForTimeout(300);
  assert(await page.$eval('#task-select', el => el.value) === '', 'Input cleared');

  // ===== 7. Task History Recording =====
  console.log('\n[7/7] Task History Recording');
  await page.fill('#task-select', 'Coding');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);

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
  assert(taskHist !== null, 'Task history stored');
  const parsedHist = JSON.parse(taskHist);
  assert(parsedHist.hasOwnProperty('Coding'), 'Coding key in history');
  const today = new Date().toISOString().slice(0, 10);
  assert(parsedHist['Coding'][today] === 1, 'Coding today count is 1');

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
