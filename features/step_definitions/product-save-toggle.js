const { Given, When, Then, Before, After, BeforeAll, AfterAll } = require('@cucumber/cucumber');
const assert = require('assert');
const path = require('path');
const http = require('http');
const fs = require('fs');
const { chromium } = require('playwright');

let server;
let browser;
let page;
const PORT = 4200;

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

async function initPlaywright() {
  if (!browser) {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    page = await context.newPage();
    global.page = page;
    global.browser = browser;
  }
}

async function closePlaywright() {
  if (page) {
    await page.close();
    page = null;
    global.page = null;
  }
  if (browser) {
    await browser.close();
    browser = null;
    global.browser = null;
  }
}

Before({ tags: '@task:product-save-toggle or @story:save-products or @scenario:save-from-shop or @scenario:save-from-product or @scenario:save-persists-reload or @scenario:unsave-product' }, initPlaywright);
After(closePlaywright);

async function ensurePage() {
  await initPlaywright();
}

// Given I am on the shop page with product cards
Given('I am on the shop page with product cards', async function () {
  await ensurePage();
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  const card = page.locator('[data-testid="product-card"]').first();
  await card.waitFor({ state: 'visible' });
});

// When I tap the save button on a product card
When('I tap the save button on a product card', async function () {
  // Let's tap the first save button
  const saveBtn = page.locator('[data-testid="save-product-btn"]').first();
  await saveBtn.waitFor({ state: 'visible' });
  
  // Store the SKU of this product card to verify later
  const card = page.locator('[data-testid="product-card"]').first();
  const addBtn = card.locator('[data-testid="add-to-cart"]');
  this.savedSku = await addBtn.getAttribute('data-add');
  
  await saveBtn.click();
});

// Then the product is saved to my favorites
Then('the product is saved to my favorites', async function () {
  // Verify localStorage contains the savedSku
  const localStorageVal = await page.evaluate(() => {
    return localStorage.getItem('bm_saved_v1');
  });
  assert.ok(localStorageVal, "localStorage should have bm_saved_v1");
  const parsed = JSON.parse(localStorageVal);
  assert.ok(parsed.includes(this.savedSku), `Expected saved list to contain ${this.savedSku}, got ${localStorageVal}`);
  
  // Also verify heart is visually filled (has class 'saved' and text '♥')
  const saveBtn = page.locator('[data-testid="save-product-btn"]').first();
  const btnClass = await saveBtn.getAttribute('class');
  assert.ok(btnClass && btnClass.includes('saved'), "Save button should have class 'saved'");
  const btnText = await saveBtn.textContent();
  assert.ok(btnText.includes('♥'), "Save button text should contain ♥");
});

// Given I am on a product detail page
Given('I am on a product detail page', async function () {
  await ensurePage();
  // Let's visit the product detail page for a specific item (e.g. balm-summer)
  await page.goto(`http://127.0.0.1:${PORT}/product.html?sku=balm-summer`);
  const buyBtn = page.locator('#p-buy');
  await buyBtn.waitFor({ state: 'visible' });
});

// When I tap the save button on the product page
When('I tap the save button on the product page', async function () {
  const saveBtn = page.locator('[data-testid="save-product-btn"]');
  await saveBtn.waitFor({ state: 'visible' });
  this.savedSku = 'balm-summer';
  await saveBtn.click();
});

// Given I have saved a product
Given('I have saved a product', async function () {
  await ensurePage();
  // Setup: open the shop page, save the first product
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  const saveBtn = page.locator('[data-testid="save-product-btn"]').first();
  await saveBtn.waitFor({ state: 'visible' });
  
  const card = page.locator('[data-testid="product-card"]').first();
  const addBtn = card.locator('[data-testid="add-to-cart"]');
  this.savedSku = await addBtn.getAttribute('data-add');
  
  await saveBtn.click();
});

// When I reload the page
When('I reload the page', async function () {
  await page.reload();
  const card = page.locator('[data-testid="product-card"]').first();
  await card.waitFor({ state: 'visible' });
});

// Then the product remains saved
Then('the product remains saved', async function () {
  // Verify localStorage contains the savedSku after reload
  const localStorageVal = await page.evaluate(() => {
    return localStorage.getItem('bm_saved_v1');
  });
  assert.ok(localStorageVal, "localStorage should have bm_saved_v1");
  const parsed = JSON.parse(localStorageVal);
  assert.ok(parsed.includes(this.savedSku), `Expected saved list to contain ${this.savedSku} after reload`);

  // Verify heart remains filled
  const saveBtn = page.locator('[data-testid="save-product-btn"]').first();
  const btnClass = await saveBtn.getAttribute('class');
  assert.ok(btnClass && btnClass.includes('saved'), "Save button should retain class 'saved' after reload");
  const btnText = await saveBtn.textContent();
  assert.strictEqual(btnText.trim(), '♥', "Save button text should still be ♥");
});

// Given I have a product currently saved
Given('I have a product currently saved', async function () {
  await ensurePage();
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  const saveBtn = page.locator('[data-testid="save-product-btn"]').first();
  await saveBtn.waitFor({ state: 'visible' });
  
  const card = page.locator('[data-testid="product-card"]').first();
  const addBtn = card.locator('[data-testid="add-to-cart"]');
  this.savedSku = await addBtn.getAttribute('data-add');
  
  // Click once to save
  await saveBtn.click();
  
  // Verify it is saved
  const localStorageVal = await page.evaluate(() => {
    return localStorage.getItem('bm_saved_v1');
  });
  assert.ok(JSON.parse(localStorageVal).includes(this.savedSku), "Should have saved product first");
});

// When I tap the save button again
When('I tap the save button again', async function () {
  const saveBtn = page.locator('[data-testid="save-product-btn"]').first();
  await saveBtn.waitFor({ state: 'visible' });
  await saveBtn.click();
});

// Then the product is removed from my favorites
Then('the product is removed from my favorites', async function () {
  const localStorageVal = await page.evaluate(() => {
    return localStorage.getItem('bm_saved_v1');
  });
  const parsed = JSON.parse(localStorageVal || '[]');
  assert.ok(!parsed.includes(this.savedSku), `Expected saved list to not contain ${this.savedSku}`);

  // Verify heart icon goes back to empty/unfilled
  const saveBtn = page.locator('[data-testid="save-product-btn"]').first();
  const btnClass = await saveBtn.getAttribute('class');
  assert.ok(!btnClass || !btnClass.includes('saved'), "Save button should not have class 'saved'");
  const btnText = await saveBtn.textContent();
  assert.ok(btnText.includes('♡'), "Save button text should contain ♡");
});