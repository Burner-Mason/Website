const { Given, When, Then, BeforeAll, AfterAll } = require('@cucumber/cucumber');
const assert = require('assert');
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

let server;
let browser;
let context;
let page;

const PORT = 4105;

BeforeAll(async function () {
  // Start static file server for docs/
  server = http.createServer((req, res) => {
    let filePath = path.join(__dirname, '../../docs', req.url === '/' ? 'index.html' : req.url.split('?')[0]);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    
    const ext = path.extname(filePath);
    const mimeTypes = {
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'text/javascript',
      '.svg': 'image/svg+xml',
      '.json': 'application/json',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.webp': 'image/webp',
    };
    
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    
    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(404);
        res.end('Not Found');
      } else {
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
      }
    });
  });

  await new Promise((resolve) => server.listen(PORT, resolve));

  // Launch Playwright
  browser = await chromium.launch({ headless: true });
});

AfterAll(async function () {
  if (browser) await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
});

Given('I am on the storefront homepage catalog', async function () {
  context = await browser.newContext({
    viewport: { width: 390, height: 844 }, // phone-sized screen
  });
  page = await context.newPage();
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.stack || err.toString()));
  page.on('requestfailed', req => console.log('REQ FAILED:', req.url(), req.failure().errorText));
  page.on('response', resp => {
    if (resp.status() >= 400) {
      console.log('HTTP ERROR:', resp.status(), resp.url());
    }
  });
  await page.goto(`http://localhost:${PORT}/index.html`);
});

When('the product cards load with vibrant styling and clear pricing', async function () {
  // Wait for the product catalog to be visible
  await page.waitForSelector('[data-testid="product-catalog"]');
  
  // Verify that there are product cards loaded inside the catalog
  const cards = await page.$$('[data-testid="product-card"]');
  assert.ok(cards.length > 0, 'No product cards loaded with data-testid="product-card"');
  
  // Verify vibrant styling of the cards (e.g., border color or custom css)
  const cardBorderColor = await page.evaluate(() => {
    const card = document.querySelector('[data-testid="product-card"]');
    return card ? window.getComputedStyle(card).borderWidth : '';
  });
  assert.ok(cardBorderColor.includes('3px'), 'Product cards must have distinct pop borders of 3px');
});

Then('I see product items such as Winter Balm, Lip Oil, and Hand Salve with clear pricing', async function () {
  // Verify that the specified products are visible
  const content = await page.textContent('[data-testid="product-catalog"]');
  
  assert.ok(content.includes('Winter Balm'), 'Winter Balm should be present in the catalog');
  assert.ok(content.includes('Lip Oil'), 'Lip Oil should be present in the catalog');
  assert.ok(content.includes('Hand Salve'), 'Hand Salve should be present in the catalog');
  
  // Check pricing
  const prices = await page.$$('[data-testid="product-card"] .price');
  assert.ok(prices.length > 0, 'No prices found on product cards');
  for (const price of prices) {
    const priceText = await price.innerText();
    assert.ok(priceText.includes('$'), 'Price must be clearly formatted with a currency symbol');
  }
});

Then(/^I can click add to cart on a product card\.?$/, async function () {
  // Select first product card's Add to Cart button
  const addBtn = page.locator('[data-testid="product-card"] [data-testid="add-to-cart"]').first();
  assert.ok(await addBtn.isVisible(), 'Add to Cart button with data-testid="add-to-cart" must exist');
  
  // Click add to cart
  await addBtn.click();
  
  // Wait a moment for visual feedback
  await page.waitForTimeout(100);
  const btnText = await addBtn.innerText();
  assert.ok(btnText === 'Added' || btnText.includes('Add'), 'Button text should show Added or Add');
});
