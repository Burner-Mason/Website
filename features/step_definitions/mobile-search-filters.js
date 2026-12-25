const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const { chromium } = require('playwright');

async function getMobilePage(world) {
  if (world.page) {
    await world.page.setViewportSize({ width: 390, height: 844 });
    return world.page;
  }
  world.browser = await chromium.launch({ headless: true });
  world.context = await world.browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  });
  world.page = await world.context.newPage();
  return world.page;
}

Given('I open the storefront on a 390px wide mobile phone screen', async function () {
  const pageInstance = await getMobilePage(this);
  const port = 4300;
  await pageInstance.goto(`http://127.0.0.1:${port}/index.html`);
  const input = pageInstance.locator('[data-testid="search-input"]');
  await input.waitFor({ state: 'visible' });
});

When('I view the header', async function () {
  const pageInstance = this.page;
  const header = pageInstance.locator('[data-testid="navigation"]');
  await header.waitFor({ state: 'visible' });
});

Then('the search input is fully visible and touch-friendly without horizontal scrolling', async function () {
  const pageInstance = this.page;
  const input = pageInstance.locator('[data-testid="search-input"]');
  
  // Fully visible
  const isVisible = await input.isVisible();
  assert.ok(isVisible, "Search input is not visible");
  
  // Touch-friendly size check
  const box = await input.boundingBox();
  assert.ok(box.height >= 44, `Search input height (${box.height}px) should be at least 44px for mobile touch friendliness`);
  
  // Can be clicked/tapped
  await input.click({ trial: true });
  
  // No horizontal scrolling
  const scrollWidth = await pageInstance.evaluate(() => document.documentElement.scrollWidth);
  const clientWidth = await pageInstance.evaluate(() => document.documentElement.clientWidth);
  assert.ok(scrollWidth <= clientWidth, `Horizontal scrolling detected: scrollWidth (${scrollWidth}) > clientWidth (${clientWidth})`);
});

When('I open the filter options', async function () {
  const pageInstance = this.page;
  const toggle = pageInstance.locator('#mobile-filter-toggle, [data-testid="filter-toggle"], .filter-toggle');
  if (await toggle.count() > 0 && await toggle.isVisible()) {
    await toggle.click();
    // Wait briefly for transition/expansion if any
    await pageInstance.waitForTimeout(200);
  }
});

Then('the category and price filters are fully visible and easy to tap', async function () {
  const pageInstance = this.page;
  const catFilter = pageInstance.locator('[data-testid="category-filter"]');
  const priceFilter = pageInstance.locator('[data-testid="price-filter"]');
  
  // Fully visible
  assert.ok(await catFilter.isVisible(), "Category filter is not visible");
  assert.ok(await priceFilter.isVisible(), "Price filter is not visible");
  
  // Touch-friendly sizes (height >= 44px)
  const catBox = await catFilter.boundingBox();
  const priceBox = await priceFilter.boundingBox();
  assert.ok(catBox.height >= 44, `Category filter height (${catBox.height}px) is less than 44px`);
  assert.ok(priceBox.height >= 44, `Price filter height (${priceBox.height}px) is less than 44px`);
  
  // Easy to tap / clickable
  await catFilter.click({ trial: true });
  await priceFilter.click({ trial: true });
  
  // No horizontal scrolling
  const scrollWidth = await pageInstance.evaluate(() => document.documentElement.scrollWidth);
  const clientWidth = await pageInstance.evaluate(() => document.documentElement.clientWidth);
  assert.ok(scrollWidth <= clientWidth, `Horizontal scrolling detected: scrollWidth (${scrollWidth}) > clientWidth (${clientWidth})`);
});

// A clean up After hook that won't conflict, using no tag so it runs on everything
After(async function () {
  if (this.page && this.page !== null) {
    // Note: page closing is handled by storefront-search's After hook, but we can safely guard and close if still open
    try {
      await this.page.close();
      this.page = null;
    } catch (e) {}
  }
  if (this.browser && this.browser !== null) {
    try {
      await this.browser.close();
      this.browser = null;
    } catch (e) {}
  }
});
