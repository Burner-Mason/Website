const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const path = require('path');
const http = require('http');
const fs = require('fs');

let server = null;
let browser = null;
let page = null;
const PORT = 4400;

async function startServer() {
  if (server) return;
  await new Promise((resolve) => {
    server = http.createServer((req, res) => {
      const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
      let reqPath = parsedUrl.pathname;
      if (reqPath === '/' || reqPath.endsWith('/')) {
        reqPath += 'checkout.html';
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

Given(/^I am on the checkout page with items in my cart totaling \$(\d+)$/, async function (total) {
  await startServer();
  await startBrowser();
  // Go to checkout page first to establish local storage domain
  await page.goto(`http://127.0.0.1:${PORT}/checkout.html`);
  
  if (parseInt(total, 10) === 34) {
    await page.evaluate(() => {
      localStorage.setItem("bm_cart_v1", JSON.stringify({
        "salve-day": 2,
        "balm-summer": 1
      }));
    });
  } else if (parseInt(total, 10) === 36) {
    await page.evaluate(() => {
      localStorage.setItem("bm_cart_v1", JSON.stringify({
        "salve-day": 2,
        "sanitizer": 1
      }));
    });
  } else {
    throw new Error(`Unsupported cart total: $${total}`);
  }
});

When('the checkout page loads', async function () {
  await page.goto(`http://127.0.0.1:${PORT}/checkout.html`);
});

Then(/^the shipping progress status near the order total displays "([^"]+)"$/, async function (expectedText) {
  const textEl = page.locator('[data-testid="checkout-shipping-text"]');
  await textEl.waitFor({ state: 'visible' });
  const text = await textEl.textContent();
  assert.strictEqual(text.trim(), expectedText);
});
