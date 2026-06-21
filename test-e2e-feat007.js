const { chromium } = require('playwright');
const fs = require('fs');

const results = [];
let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) { passed++; results.push('  PASS: ' + testName); }
  else { failed++; results.push('  FAIL: ' + testName); }
}

async function runTests() {
  console.log('============================================================');
  console.log('TEST & VERIFICATION REPORT: FEAT-007 Task Tags');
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
  assert(await page.$('#task-input') !== null, 'Task input exists');
  assert(await page.$('#task-add-btn') !== null, 'Add button exists');
  assert(await page.$('#task-tags') !== null, 'Tags container exists');
  assert(await page.$('#task-current') !== null, 'Current task display exists');
  assert(await page.$eval('#task-current', el => el.textContent) === '未选择', 'Default says 未选择');
  assert(await page.$('.task-section') !== null, 'Task section visible');

  // ===== 2. Add Task =====
  console.log('\n[2/8] Add Task');
  await page.fill('#task-input', 'Coding');
  await page.click('#task-add-btn');
  await page.waitForTimeout(300);
  assert(await page.$eval('#task-input', el => el.value) === '', 'Input cleared');
  const tags1 = await page.$$('.task-tag');
  assert(tags1.length === 1, 'One tag after add (got ' + tags1.length + ')');
  const tag1Text = await page.$eval('.task-tag span:first-child', el => el.textContent);
  assert(tag1Text === 'Coding', 'Tag text is Coding (got ' + tag1Text + ')');

  // Add second task via Enter key
  await page.fill('#task-input', 'Reading');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  const tags2 = await page.$$('.task-tag');
  assert(tags2.length === 2, 'Two tags after second add (got ' + tags2.length + ')');

  // ===== 3. Select Task =====
  console.log('\n[3/8] Select Task');
  // Click the first tag's first span to select
  await page.click('.task-tag span:first-child');
  await page.waitForTimeout(300);
  assert(await page.$eval('#task-current', el => el.textContent) === 'Coding', 'Current shows Coding');
  const activeTags = await page.$$('.task-tag.active');
  assert(activeTags.length === 1, 'One active tag');

  // Click again to deselect
  await page.click('.task-tag.active span:first-child');
  await page.waitForTimeout(300);
  assert(await page.$eval('#task-current', el => el.textContent) === '未选择', 'Deselected shows 未选择');

  // Select Reading (second tag)
  const allTagSpans = await page.$$('.task-tag span:first-child');
  await allTagSpans[1].click();
  await page.waitForTimeout(300);
  assert(await page.$eval('#task-current', el => el.textContent) === 'Reading', 'Current shows Reading');

  // ===== 4. Task Persistence =====
  console.log('\n[4/8] Task Persistence');
  const storedTasks = await page.evaluate(() => localStorage.getItem('fanqie_tasks'));
  assert(storedTasks !== null, 'Tasks stored in localStorage');
  const parsedTasks = JSON.parse(storedTasks);
  assert(Array.isArray(parsedTasks) && parsedTasks.length === 2, 'Two tasks stored');
  assert(parsedTasks.includes('Coding') && parsedTasks.includes('Reading'), 'Task names correct');

  // Reload and verify tags persist
  await page.reload();
  await page.waitForSelector('#timer-display');
  await page.waitForTimeout(500);
  const tagsAfterReload = await page.$$('.task-tag');
  assert(tagsAfterReload.length === 2, 'Two tags after reload (got ' + tagsAfterReload.length + ')');

  // ===== 5. Delete Task =====
  console.log('\n[5/8] Delete Task');
  // Delete Reading tag by clicking its delete button
  // Find Reading tag's delete button
  const allDeleteBtns = await page.$$('.tag-delete');
  let readingDeleted = false;
  for (const btn of allDeleteBtns) {
    const parentText = await btn.evaluate(el => el.parentElement.querySelector('span:first-child').textContent);
    if (parentText === 'Reading') {
      await btn.click();
      readingDeleted = true;
      break;
    }
  }
  assert(readingDeleted, 'Reading tag deleted');
  await page.waitForTimeout(300);
  const tagsAfterDel = await page.$$('.task-tag');
  assert(tagsAfterDel.length === 1, 'One tag after delete (got ' + tagsAfterDel.length + ')');
  assert(await page.$eval('#task-current', el => el.textContent) === '未选择', 'Deselected after delete');

  // ===== 6. Task History Recording =====
  console.log('\n[6/8] Task History Recording');
  // Select Coding task
  await page.click('.task-tag span:first-child');
  await page.waitForTimeout(300);
  assert(await page.$eval('#task-current', el => el.textContent) === 'Coding', 'Coding selected');

  // Use settings to set 1-min pomodoro
  await page.click('#settings-btn');
  await page.waitForTimeout(200);
  await page.fill('#setting-pomodoro', '1');
  await page.click('#setting-save');
  await page.waitForTimeout(300);

  // Set state to pomodoro and call onTimeUp directly
  await page.evaluate(() => {
    window.Timer.state = 'pomodoro';
    window.Timer.selectedTask = 'Coding';
    window.Timer.remaining = 0;
    window.Timer.onTimeUp();
  });
  await page.waitForTimeout(2500);

  // Check task history was recorded
  const taskHist = await page.evaluate(() => localStorage.getItem('fanqie_task_history'));
  console.log('Task history raw:', taskHist);
  assert(taskHist !== null, 'Task history stored');
  const parsedHist = JSON.parse(taskHist);
  console.log('Parsed history:', JSON.stringify(parsedHist));
  assert(parsedHist.hasOwnProperty('Coding'), 'Coding key in history');
  const today = new Date().toISOString().slice(0, 10);
  console.log('Today key:', today);
  console.log('Coding entry:', JSON.stringify(parsedHist['Coding']));
  assert(parsedHist['Coding'] && parsedHist['Coding'][today] === 1, 'Coding today count is 1');

  // ===== 7. History Grouped by Task =====
  console.log('\n[7/8] History Grouped by Task');
  const taskHeaders = await page.$$('.history-task-header');
  assert(taskHeaders.length >= 1, 'At least one task header in history (got ' + taskHeaders.length + ')');
  const headerText = await page.$eval('.history-task-header', el => el.textContent);
  assert(headerText.includes('Coding'), 'History header includes Coding');

  // ===== 8. XSS Prevention =====
  console.log('\n[8/8] XSS Prevention');
  await page.fill('#task-input', '<b>bold</b>');
  await page.click('#task-add-btn');
  await page.waitForTimeout(300);
  const allTags = await page.$$('.task-tag span:first-child');
  const lastTagText = await allTags[allTags.length - 1].evaluate(el => el.textContent);
  assert(lastTagText === '<b>bold</b>', 'HTML escaped in tag name');

  await browser.close();

  // ===== SUMMARY =====
  console.log('\n============================================================');
  console.log('TEST SUMMARY');
  console.log('============================================================');
  console.log(results.join('\n'));
  console.log('\nTotal: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
  console.log('Verdict: ' + (failed === 0 ? 'ALL TESTS PASSED' : failed + ' TESTS FAILED'));
  console.log('============================================================');

  // Save screenshot for evidence
  if (failed === 0) {
    console.log('\nAll tests passed!');
  }

  if (failed > 0) process.exit(1);
}

runTests().catch(err => { console.error('Error:', err.message); process.exit(1); });
