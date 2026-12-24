const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');

const PORT = 4100;

// Helper to set localStorage before page loads
async function setInitialHistory(skus) {
  await global.page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await global.page.evaluate((skusList) => {
    window.localStorage.setItem('bm_recently_viewed_v1', JSON.stringify(skusList));
  }, skus);
}

Given('I have viewed other products previously', async function () {
  await setInitialHistory(['lip-oil', 'balm-original', 'sanitizer', 'salve-day']);
});

When('I open a product detail page', async function () {
  await global.page.goto(`http://127.0.0.1:${PORT}/product.html?sku=balm-summer`);
  await global.page.waitForSelector('#product-detail');
});

Then('a recently viewed products section lists up to 4 previously viewed items in reverse chronological order', async function () {
  const container = global.page.locator('[data-testid="recently-viewed-container"]');
  await container.waitFor({ state: 'visible' });
  assert.ok(await container.isVisible(), 'Recently viewed container must be visible');

  const items = global.page.locator('[data-testid="recently-viewed-item"]');
  const count = await items.count();
  assert.strictEqual(count, 4, 'Should list exactly 4 items');

  // Verify reverse chronological order:
  const expectedNames = ['Lip Oil', 'Balm', 'Hand Sanitizer', 'Hand Salve — Day'];
  for (let i = 0; i < count; i++) {
    const text = await items.nth(i).locator('h3').textContent();
    assert.strictEqual(text.trim(), expectedNames[i], `Item at index ${i} should be ${expectedNames[i]}`);
  }
});

Given("I am viewing product A's detail page", async function () {
  await setInitialHistory(['balm-summer', 'lip-oil']);
  await global.page.goto(`http://127.0.0.1:${PORT}/product.html?sku=balm-summer`);
});

Then('product A does not appear in the recently viewed products list', async function () {
  const container = global.page.locator('[data-testid="recently-viewed-container"]');
  await container.waitFor({ state: 'visible' });

  const items = global.page.locator('[data-testid="recently-viewed-item"]');
  const count = await items.count();
  
  assert.strictEqual(count, 1, 'Only 1 item should be in the list');
  const text = await items.nth(0).locator('h3').textContent();
  assert.strictEqual(text.trim(), 'Lip Oil', 'Should display Lip Oil');

  for (let i = 0; i < count; i++) {
    const itemText = await items.nth(i).locator('h3').textContent();
    assert.ok(!itemText.includes('Summer Balm'), 'Summer Balm should not be in recently viewed list');
  }
});

Given('I have viewed product A and then viewed product B', async function () {
  await setInitialHistory(['lip-oil', 'balm-summer']);
});

When('I view product A again and then open product C', async function () {
  // 1. View product A again (balm-summer)
  await global.page.goto(`http://127.0.0.1:${PORT}/product.html?sku=balm-summer`);
  await global.page.waitForSelector('#product-detail');

  // 2. Open product C (salve-day)
  await global.page.goto(`http://127.0.0.1:${PORT}/product.html?sku=salve-day`);
  await global.page.waitForSelector('#product-detail');
});

Then('product A is first in the recently viewed list and shows once', async function () {
  const container = global.page.locator('[data-testid="recently-viewed-container"]');
  await container.waitFor({ state: 'visible' });

  const items = global.page.locator('[data-testid="recently-viewed-item"]');
  const count = await items.count();
  assert.strictEqual(count, 2, 'Should list exactly 2 items');

  const firstItemText = await items.nth(0).locator('h3').textContent();
  assert.strictEqual(firstItemText.trim(), 'Summer Balm', 'First item should be Summer Balm');

  const secondItemText = await items.nth(1).locator('h3').textContent();
  assert.strictEqual(secondItemText.trim(), 'Lip Oil', 'Second item should be Lip Oil');
});

Given('I have not viewed any other products yet', async function () {
  await setInitialHistory([]);
});

Then('the recently viewed section is not displayed', async function () {
  const container = global.page.locator('[data-testid="recently-viewed-container"]');
  const isVisible = await container.isVisible();
  assert.ok(!isVisible, 'Recently viewed section should be hidden');
});
