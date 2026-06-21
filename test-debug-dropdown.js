const { chromium } = require('playwright');
async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('file:///C:/AI_SOFTWARE/fanqie_clock_for_codex/index.html');
  await page.waitForSelector('#timer-display');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#timer-display');
  await page.waitForTimeout(500);

  // Add a task
  await page.fill('#task-select', 'Coding');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);

  // Check tasks in storage
  const tasks = await page.evaluate(() => JSON.parse(localStorage.getItem('fanqie_tasks') || '[]'));
  console.log('Tasks in storage:', tasks);

  // Click input to focus
  await page.click('#task-select');
  await page.waitForTimeout(300);

  // Check dropdown
  const dropdownHTML = await page.$eval('#task-dropdown', el => el.innerHTML);
  console.log('Dropdown HTML:', dropdownHTML);
  const isShow = await page.$eval('#task-dropdown', el => el.classList.contains('show'));
  console.log('Dropdown show:', isShow);

  await browser.close();
}
main().catch(e => console.error(e));
