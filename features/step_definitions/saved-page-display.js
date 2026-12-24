const { Given, When, Then, Before, After } = require('@cucumber/cucumber');
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');

let browser;
let page;
const savedItems = ["balm-summer", "lip-oil"];

After(async function () {
  if (browser) {
    await browser.close();
    browser = null;
    page = null;
  }
});

Given('I have saved products and navigate to the Saved page', async function () {
  if (!browser) {
    browser = await chromium.launch({ headless: true });
  }
  const context = await browser.newContext();
  await context.addInitScript((items) => {
    window.localStorage.setItem('bm_saved_v1', JSON.stringify(items));
  }, savedItems);

  page = await context.newPage();
  const filePath = path.resolve(__dirname, '../../docs/saved.html');
  await page.goto(`file://${filePath}`);
});

When('the saved page loads', async function () {
  const navigation = page.locator('[data-testid="navigation"]');
  await navigation.waitFor({ state: 'visible' });
});

Then('my saved products are listed within the saved container', async function () {
  const container = page.locator('[data-testid="saved-container"]');
  await container.waitFor({ state: 'visible' });

  const items = page.locator('[data-testid="saved-item"]');
  const count = await items.count();
  assert.strictEqual(count, savedItems.length, `Expected ${savedItems.length} items in container, found ${count}`);
});

Given('I have a saved product in my saved list on the Saved page', async function () {
  if (!browser) {
    browser = await chromium.launch({ headless: true });
  }
  const context = await browser.newContext();
  await context.addInitScript((items) => {
    window.localStorage.setItem('bm_saved_v1', JSON.stringify(items));
  }, [savedItems[0]]);

  page = await context.newPage();
  const filePath = path.resolve(__dirname, '../../docs/saved.html');
  await page.goto(`file://${filePath}`);
});

When('I click the remove button on the saved product', async function () {
  const removeBtn = page.locator('[data-testid="saved-remove"]').first();
  await removeBtn.waitFor({ state: 'visible' });
  await removeBtn.click();
});

Then('the product is removed from the saved list', async function () {
  const emptyState = page.locator('[data-testid="empty-saved"]');
  await emptyState.waitFor({ state: 'visible' });

  const items = page.locator('[data-testid="saved-item"]');
  const count = await items.count();
  assert.strictEqual(count, 0, `Expected 0 items in container, found ${count}`);

  const storageValue = await page.evaluate(() => localStorage.getItem('bm_saved_v1'));
  const parsed = JSON.parse(storageValue);
  assert.ok(Array.isArray(parsed) && parsed.length === 0, `Expected storage list to be empty, got ${storageValue}`);
});

When('I click the add-to-bag button on the saved product', async function () {
  const addToBagBtn = page.locator('[data-testid="saved-add-to-bag"]').first();
  await addToBagBtn.waitFor({ state: 'visible' });
  await addToBagBtn.click();
});

Then('the product is added to my shopping bag', async function () {
  const cartCountEl = page.locator('#cart-count');
  await cartCountEl.waitFor({ state: 'visible' });
  const text = await cartCountEl.textContent();
  assert.strictEqual(parseInt(text, 10), 1, `Expected cart count to be 1, got ${text}`);

  const cartStorage = await page.evaluate(() => localStorage.getItem('bm_cart_v1'));
  const parsed = JSON.parse(cartStorage);
  assert.strictEqual(parsed[savedItems[0]], 1, `Expected product to be in cart storage with qty 1`);
});

Then('the product remains in my saved list', async function () {
  const items = page.locator('[data-testid="saved-item"]');
  const count = await items.count();
  assert.strictEqual(count, 1, `Expected product to still be in saved list`);

  const storageValue = await page.evaluate(() => localStorage.getItem('bm_saved_v1'));
  const parsed = JSON.parse(storageValue);
  assert.ok(Array.isArray(parsed) && parsed.includes(savedItems[0]), `Expected product to remain in saved storage list`);
});

Given('I have no saved products and navigate to the Saved page', async function () {
  if (!browser) {
    browser = await chromium.launch({ headless: true });
  }
  const context = await browser.newContext();
  await context.addInitScript(() => {
    window.localStorage.setItem('bm_saved_v1', JSON.stringify([]));
  });

  page = await context.newPage();
  const filePath = path.resolve(__dirname, '../../docs/saved.html');
  await page.goto(`file://${filePath}`);
});

Then('a friendly message is displayed with a link back to the shop catalog', async function () {
  const emptyState = page.locator('[data-testid="empty-saved"]');
  await emptyState.waitFor({ state: 'visible' });

  const shopLink = page.locator('[data-testid="empty-shop-link"]');
  await shopLink.waitFor({ state: 'visible' });

  const href = await shopLink.getAttribute('href');
  assert.strictEqual(href, 'index.html', `Expected empty state shop link to be index.html, got ${href}`);
});
