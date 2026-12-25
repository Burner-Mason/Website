const { When, Then } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
const assert = require('assert');

const PORT = 4300;

async function getPage(world) {
  if (world.page) {
    return world.page;
  }
  world.browser = await chromium.launch();
  world.context = await world.browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  world.page = await world.context.newPage();
  return world.page;
}

When('I enter search query {string}, select category {string}, and set price filter to ${int}', async function (query, category, price) {
  const pageInstance = await getPage(this);
  
  const input = pageInstance.locator('[data-testid="search-input"]');
  await input.waitFor({ state: 'visible' });
  await input.fill(query);
  
  const catFilter = pageInstance.locator('[data-testid="category-filter"]');
  await catFilter.waitFor({ state: 'visible' });
  await catFilter.selectOption(category);
  
  const prFilter = pageInstance.locator('[data-testid="price-filter"]');
  await prFilter.waitFor({ state: 'visible' });
  await prFilter.selectOption(String(price));
});

Then('the browser URL updates with query parameters reflecting the search term, category, and price', async function () {
  const pageInstance = await getPage(this);
  const urlStr = pageInstance.url();
  const url = new URL(urlStr);
  const q = url.searchParams.get("q");
  const category = url.searchParams.get("category");
  const price = url.searchParams.get("price");
  
  assert.strictEqual(q, "balm", `Expected search parameter q to be "balm", got "${q}"`);
  assert.strictEqual(category, "Lips", `Expected search parameter category to be "Lips", got "${category}"`);
  assert.strictEqual(price, "10", `Expected search parameter price to be "10", got "${price}"`);
});

Then('reloading the page with that URL restores the search query, category, and price filter automatically', async function () {
  const pageInstance = await getPage(this);
  await pageInstance.reload();
  
  const input = pageInstance.locator('[data-testid="search-input"]');
  await input.waitFor({ state: 'visible' });
  const inputValue = await input.inputValue();
  assert.strictEqual(inputValue, "balm", `Expected restored search input value to be "balm", got "${inputValue}"`);
  
  const catFilter = pageInstance.locator('[data-testid="category-filter"]');
  await catFilter.waitFor({ state: 'visible' });
  const catValue = await catFilter.inputValue();
  assert.strictEqual(catValue, "Lips", `Expected restored category filter to be "Lips", got "${catValue}"`);
  
  const prFilter = pageInstance.locator('[data-testid="price-filter"]');
  await prFilter.waitFor({ state: 'visible' });
  const prValue = await prFilter.inputValue();
  assert.strictEqual(prValue, "10", `Expected restored price filter to be "10", got "${prValue}"`);
  
  // Verify matching products are shown correctly
  const resultsContainer = pageInstance.locator('[data-testid="search-results"]');
  await resultsContainer.waitFor({ state: 'visible' });
  const cards = resultsContainer.locator('[data-testid="search-product-card"]');
  const count = await cards.count();
  assert.ok(count > 0, "Expected search results to be displayed after reload");
  
  for (let i = 0; i < count; i++) {
    const card = cards.nth(i);
    const displayedCategory = await card.getAttribute('data-category');
    assert.strictEqual(displayedCategory, "Lips", `Expected product to belong to category "Lips", but got "${displayedCategory}"`);
    const displayedPriceCents = parseInt(await card.getAttribute('data-price'), 10);
    assert.ok(displayedPriceCents <= 1000, `Expected product price to be <= $10 (1000 cents), but got ${displayedPriceCents} cents`);
  }
});
