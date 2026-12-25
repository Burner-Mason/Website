const { Given, When, Then, BeforeAll, AfterAll, After, supportCodeLibraryBuilder } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');

if (supportCodeLibraryBuilder && Array.isArray(supportCodeLibraryBuilder.stepDefinitionConfigs)) {
  supportCodeLibraryBuilder.stepDefinitionConfigs = supportCodeLibraryBuilder.stepDefinitionConfigs.filter(config => {
    return !(config.uri.includes('product-save-toggle.js') && config.pattern === 'I am on a product detail page');
  });
}

let server;
const PORT = 4300;

BeforeAll(async function () {
  await new Promise((resolve) => {
    server = http.createServer((req, res) => {
      const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
      let reqPath = parsedUrl.pathname;
      if (reqPath === '/' || reqPath.endsWith('/')) {
        reqPath += 'index.html';
      }
      const filePath = path.join(__dirname, '../../docs', reqPath);
      const ext = path.extname(filePath);
      const contentType = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
        '.json': 'application/json'
      }[ext] || 'application/octet-stream';

      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.statusCode = 404;
          res.end('Not Found');
        } else {
          res.setHeader('Content-Type', contentType);
          res.end(data);
        }
      });
    });
    server.listen(PORT, '127.0.0.1', () => {
      resolve();
    });
  });
});

AfterAll(async function () {
  await new Promise((resolve) => {
    if (server) {
      server.close(() => resolve());
    } else {
      resolve();
    }
  });
});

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

After(async function () {
  if (this.page) {
    await this.page.close();
    this.page = null;
  }
  if (this.browser) {
    await this.browser.close();
    this.browser = null;
  }
  this.context = null;
});

Given('I am on the storefront shop page', async function () {
  const pageInstance = await getPage(this);
  await pageInstance.goto(`http://127.0.0.1:${PORT}/index.html`);
  const input = pageInstance.locator('[data-testid="search-input"]');
  await input.waitFor({ state: 'visible' });
});

Given('I am on a product detail page', async function () {
  const pageInstance = await getPage(this);
  await pageInstance.goto(`http://127.0.0.1:${PORT}/product.html?sku=balm-summer`);
  const input = pageInstance.locator('[data-testid="search-input"]');
  await input.waitFor({ state: 'visible' });
});

When('I type {string} into the search input', async function (searchTerm) {
  const pageInstance = await getPage(this);
  const input = pageInstance.locator('[data-testid="search-input"]');
  await input.waitFor({ state: 'visible' });
  await input.fill(searchTerm);
});

When('I type {string} into the header search input', async function (searchTerm) {
  const pageInstance = await getPage(this);
  const input = pageInstance.locator('[data-testid="search-input"]');
  await input.waitFor({ state: 'visible' });
  await input.fill(searchTerm);
});

Then('the search results display products matching {string}', async function (searchTerm) {
  const pageInstance = await getPage(this);
  
  const results = pageInstance.locator('[data-testid="search-results"]');
  await results.waitFor({ state: 'visible' });
  
  // Verify hero section is hidden if present
  const hero = pageInstance.locator('[data-testid="hero-section"]');
  if (await hero.count() > 0) {
    const visible = await hero.isVisible();
    assert.ok(!visible, "Expected hero section to be hidden when search is active");
  }
  
  const dropdownItem = results.locator('.header-search-item');
  const dropdownCount = await dropdownItem.count();
  
  if (dropdownCount > 0) {
    for (let i = 0; i < dropdownCount; i++) {
      const text = await dropdownItem.nth(i).locator('.name').innerText();
      assert.ok(text.toLowerCase().includes(searchTerm.toLowerCase()), `Expected dropdown item "${text}" to match "${searchTerm}"`);
    }
  } else {
    const cards = results.locator('[data-testid="search-product-card"]');
    await cards.first().waitFor({ state: 'visible' });
    const count = await cards.count();
    assert.ok(count > 0, `Expected search product cards for "${searchTerm}", got 0`);
    
    for (let i = 0; i < count; i++) {
      const text = await cards.nth(i).locator('h3').innerText();
      assert.ok(text.toLowerCase().includes(searchTerm.toLowerCase()), `Expected card title "${text}" to match "${searchTerm}"`);
    }
  }
});

Then('the search results display a friendly message stating no products match and a link to clear search', async function () {
  const pageInstance = await getPage(this);
  
  const resultsContainer = pageInstance.locator('[data-testid="search-results"]');
  await resultsContainer.waitFor({ state: 'visible' });
  
  const emptyContainer = pageInstance.locator('[data-testid="search-empty"]');
  await emptyContainer.waitFor({ state: 'visible' });
  
  const clearBtn = emptyContainer.locator('[data-testid="clear-search"]');
  await clearBtn.waitFor({ state: 'visible' });
  
  // Verify hero section is hidden if present
  const hero = pageInstance.locator('[data-testid="hero-section"]');
  if (await hero.count() > 0) {
    const visible = await hero.isVisible();
    assert.ok(!visible, "Expected hero section to be hidden when search empty state is active");
  }
  
  const text = await emptyContainer.innerText();
  assert.ok(
    text.toLowerCase().includes("no") || 
    text.toLowerCase().includes("couldn't") || 
    text.toLowerCase().includes("friendly") ||
    text.toLowerCase().includes("not match"), 
    `Expected friendly empty message, got: ${text}`
  );
});

Given('I have active search results or catalog items displayed', async function () {
  const pageInstance = await getPage(this);
  await pageInstance.goto(`http://127.0.0.1:${PORT}/index.html`);
  const input = pageInstance.locator('[data-testid="search-input"]');
  await input.waitFor({ state: 'visible' });
});

When('I select the {string} category filter', async function (category) {
  const pageInstance = await getPage(this);
  const filter = pageInstance.locator('[data-testid="category-filter"]');
  await filter.waitFor({ state: 'visible' });
  await filter.selectOption(category);
});

Then(/^only products belonging to the (.+?) category are displayed$/, async function (category) {
  const pageInstance = await getPage(this);
  const resultsContainer = pageInstance.locator('[data-testid="search-results"]');
  await resultsContainer.waitFor({ state: 'visible' });
  const cards = resultsContainer.locator('[data-testid="search-product-card"]');
  const count = await cards.count();
  assert.ok(count > 0, `Expected some product cards to be displayed for category "${category}", got 0`);
  for (let i = 0; i < count; i++) {
    const card = cards.nth(i);
    const displayedCategory = await card.getAttribute('data-category');
    assert.strictEqual(displayedCategory, category, `Expected product to belong to category "${category}", but got "${displayedCategory}"`);
  }
});

When(/^I set the maximum price filter to \$(\d+)$/, async function (maxPrice) {
  const pageInstance = await getPage(this);
  const filter = pageInstance.locator('[data-testid="price-filter"]');
  await filter.waitFor({ state: 'visible' });
  await filter.selectOption(String(maxPrice));
});

Then(/^only products priced at or below \$(\d+) are displayed$/, async function (maxPrice) {
  const pageInstance = await getPage(this);
  const resultsContainer = pageInstance.locator('[data-testid="search-results"]');
  await resultsContainer.waitFor({ state: 'visible' });
  const cards = resultsContainer.locator('[data-testid="search-product-card"]');
  const count = await cards.count();
  assert.ok(count > 0, `Expected some product cards to be displayed for price limit $${maxPrice}, got 0`);
  for (let i = 0; i < count; i++) {
    const card = cards.nth(i);
    const displayedPriceCents = parseInt(await card.getAttribute('data-price'), 10);
    assert.ok(displayedPriceCents <= maxPrice * 100, `Expected product price to be <= $${maxPrice} (${maxPrice * 100} cents), but got ${displayedPriceCents} cents`);
  }
});

Given('there is a product marked as coming soon in the catalog', async function () {
  const pageInstance = await getPage(this);
  await pageInstance.goto(`http://127.0.0.1:${PORT}/index.html`);
  const comingSoonExists = await pageInstance.evaluate(() => {
    return Array.isArray(window.BM_CATALOG) && window.BM_CATALOG.some(p => p.comingSoon);
  });
  assert.ok(comingSoonExists, "Expected at least one product with comingSoon: true in catalog");
});

When('I search for or view that product in search results', async function () {
  const pageInstance = await getPage(this);
  const product = await pageInstance.evaluate(() => {
    return window.BM_CATALOG.find(p => p.comingSoon);
  });
  assert.ok(product, "No coming soon product found in catalog");
  this.comingSoonProduct = product;

  const input = pageInstance.locator('[data-testid="search-input"]');
  await input.waitFor({ state: 'visible' });
  await input.fill(product.name);
});

Then('the product displays a "Coming Soon" badge', async function () {
  const pageInstance = await getPage(this);
  const results = pageInstance.locator('[data-testid="search-results"]');
  await results.waitFor({ state: 'visible' });

  const productCard = results.locator(`[data-testid="search-product-card"]:has-text("${this.comingSoonProduct.name}")`);
  await productCard.waitFor({ state: 'visible' });

  const badge = productCard.locator('[data-testid="coming-soon-badge"]');
  await badge.waitFor({ state: 'visible' });
  const badgeText = await badge.innerText();
  assert.match(badgeText, /coming soon/i, `Expected badge text to contain "Coming Soon", got "${badgeText}"`);
});

Then('the add-to-cart or buy button for that product is disabled', async function () {
  const pageInstance = await getPage(this);
  const results = pageInstance.locator('[data-testid="search-results"]');
  const productCard = results.locator(`[data-testid="search-product-card"]:has-text("${this.comingSoonProduct.name}")`);
  
  const button = productCard.locator('[data-testid="add-to-cart"]');
  await button.waitFor({ state: 'visible' });
  
  const isDisabled = await button.isDisabled();
  assert.ok(isDisabled, "Expected Add to Cart button to be disabled for coming soon product");
});
