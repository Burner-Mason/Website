const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const path = require('path');
const http = require('http');
const fs = require('fs');

let server = null;
let browser = null;
let page = null;
const PORT = 4350;

async function startServer() {
  if (server) return;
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
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.webp': 'image/webp'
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
}

async function startBrowser() {
  if (browser) return;
  const { chromium } = require('playwright');
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  page = await context.newPage();
}

After(async function () {
  if (page) {
    await page.close();
    page = null;
  }
  if (browser) {
    await browser.close();
    browser = null;
  }
  if (server) {
    await new Promise((resolve) => server.close(() => resolve()));
    server = null;
  }
});

Given('I navigate to the Lip Oil landing page at lip-oil.html', async function () {
  await startServer();
  await startBrowser();
  await page.goto(`http://127.0.0.1:${PORT}/lip-oil.html`);
});

When('the page loads with the signature blue bottle photo and $12 price', async function () {
  const heroImg = page.locator('img[data-testid="hero-image"]');
  await heroImg.waitFor({ state: 'visible' });
  const src = await heroImg.getAttribute('src');
  assert.ok(src && src.includes('lip-oil-hero-window.png'), `Hero image source must be "assets/lip-oil-hero-window.png", got: ${src}`);

  const priceEl = page.locator('[data-testid="product-price"]');
  await priceEl.waitFor({ state: 'visible' });
  const priceText = await priceEl.textContent();
  assert.ok(priceText.includes('$12'), `Price tag must display $12, got: ${priceText}`);
});

Then('I see benefits explaining non-sticky shine and ingredients rosehip, jojoba, and Vitamin E', async function () {
  const benefitsEl = page.locator('[data-testid="product-benefits"]');
  await benefitsEl.waitFor({ state: 'visible' });
  const benefitsText = await benefitsEl.textContent();
  const lowerBenefits = benefitsText.toLowerCase();
  assert.ok(lowerBenefits.includes('non-sticky') && lowerBenefits.includes('shine'), `Benefits must explain "non-sticky shine", got: ${benefitsText}`);

  const ingredientsEl = page.locator('[data-testid="product-ingredients"]');
  await ingredientsEl.waitFor({ state: 'visible' });
  const ingredientsText = await ingredientsEl.textContent();
  const lowerIngredients = ingredientsText.toLowerCase();
  assert.ok(
    lowerIngredients.includes('rosehip') &&
    lowerIngredients.includes('jojoba') &&
    lowerIngredients.includes('vitamin e'),
    `Ingredients must list rosehip, jojoba, and Vitamin E, got: ${ingredientsText}`
  );
});

When('I press add to bag', async function () {
  const addBtn = page.locator('[data-testid="add-to-bag"]');
  await addBtn.waitFor({ state: 'visible' });
  await addBtn.click();
  // Wait a short moment for storage / ui state to update
  await page.waitForTimeout(500);
});

Then('the Lip Oil is added to my shopping bag', async function () {
  // 1. Verify localStorage
  const cart = await page.evaluate(() => {
    return JSON.parse(localStorage.getItem('bm_cart_v1') || '{}');
  });
  assert.ok(cart['lip-oil'] > 0, `Lip Oil must be present in the cart, got: ${JSON.stringify(cart)}`);

  // 2. Verify drawer/header UI count update
  const cartCountEl = page.locator('[data-testid="header-cart-count"]');
  await cartCountEl.waitFor({ state: 'visible' });
  const cartCountText = await cartCountEl.textContent();
  assert.ok(parseInt(cartCountText, 10) > 0, `Cart count in header must be greater than 0, got: ${cartCountText}`);
});
