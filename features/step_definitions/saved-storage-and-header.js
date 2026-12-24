const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');

let browser;
let page;
const savedItems = ["balm-summer", "lip-oil"]; // 2 items

Given('I have saved items in my list', async function () {
  if (!browser) {
    browser = await chromium.launch({ headless: true });
  }
});

When('I view the site header on the shop or saved page', async function () {
  if (!browser) {
    browser = await chromium.launch({ headless: true });
  }
  const context = await browser.newContext();
  await context.addInitScript((items) => {
    window.localStorage.setItem('bm_saved_v1', JSON.stringify(items));
  }, savedItems);

  page = await context.newPage();

  const filePath = path.resolve(__dirname, '../../docs/index.html');
  await page.goto(`file://${filePath}`);

  const header = page.locator('[data-testid="navigation"]');
  await header.waitFor({ state: 'visible' });
});

Then('the saved link displays the correct count of saved items', async function () {
  const savedLink = page.locator('[data-testid="header-saved-link"]');
  await savedLink.waitFor({ state: 'visible' });

  const savedCountEl = page.locator('#saved-count');
  await savedCountEl.waitFor({ state: 'visible' });

  const countText = await savedCountEl.textContent();
  assert.strictEqual(parseInt(countText, 10), savedItems.length, `Expected saved count to be ${savedItems.length}, got ${countText}`);
});

After(async function () {
  if (browser) {
    await browser.close();
    browser = null;
    page = null;
  }
});
