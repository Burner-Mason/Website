const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

let server = null;
let browser = null;
let page = null;
let PORT = 0;
let requestsMade = [];

async function startServer() {
  if (server) return;
  requestsMade = [];
  await new Promise((resolve) => {
    server = http.createServer((req, res) => {
      console.log('MOCK SERVER RECV:', req.method, req.url);

      // Allow CORS
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      const parsedUrl = new URL(req.url, `http://127.0.0.1:8000`);
      let reqPath = parsedUrl.pathname;

      // Mock endpoints
      if (req.method === 'POST' && reqPath === '/rates') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          rates: [
            { id: "rate_123", label: "Standard Shipping", amount: 500, eta: "3-5 days" }
          ]
        }));
        return;
      }

      if (req.method === 'POST' && (reqPath === '/checkout' || reqPath === '/')) {
        let bodyChunks = [];
        req.on('data', chunk => {
          bodyChunks.push(chunk);
        }).on('end', () => {
          const bodyText = Buffer.concat(bodyChunks).toString();
          let bodyJson = {};
          try {
            bodyJson = JSON.parse(bodyText);
          } catch (e) {}

          requestsMade.push(bodyJson);

          res.writeHead(200, { 'Content-Type': 'application/json' });
          const respObj = {
            url: "https://checkout.stripe.com/pay/mock_session_abc123",
            amount: 3299,
            giftMessage: bodyJson.giftMessage || ""
          };
          res.end(JSON.stringify(respObj));
        });
        return;
      }

      // Otherwise, serve static files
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

    server.listen(0, '127.0.0.1', () => {
      PORT = server.address().port;
      resolve();
    });
  });
}

async function startBrowser() {
  if (browser) return;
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

Given('I am on the checkout page with items in my cart', async function () {
  await startServer();
  await startBrowser();

  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.error('PAGE ERROR:', err));
  page.on('requestfailed', req => console.log('REQUEST FAILED:', req.url(), req.failure()?.errorText));
  page.on('response', res => {
    if (res.status() >= 400) {
      console.log('HTTP ERROR:', res.url(), res.status());
    }
  });

  // Route js/config.js to point to our mock local server
  await page.route('**/js/config.js', async route => {
    await route.fulfill({
      contentType: 'text/javascript',
      body: `
        window.BM_CONFIG = {
          RATES_URL: "http://127.0.0.1:${PORT}/rates",
          CHECKOUT_URL: "http://127.0.0.1:${PORT}/",
          STRIPE_PUBLISHABLE_KEY: "pk_test_mock",
          FREE_SHIPPING_THRESHOLD: 3500
        };
      `
    });
  });

  // Intercept the Stripe JS library request to avoid hitting the internet / timing out
  await page.route('https://js.stripe.com/v3/', async route => {
    await route.fulfill({
      contentType: 'text/javascript',
      body: 'window.Stripe = function() { return { elements: function() { return { create: function() { return { mount: function() {}, on: function() {} }; } }; } }; };'
    });
  });

  // Intercept checkout.js to prevent redirect from unloading the page
  await page.route('**/js/checkout.js', async route => {
    const originalJs = fs.readFileSync(path.join(__dirname, '../../docs/js/checkout.js'), 'utf8');
    const modifiedJs = originalJs.replaceAll('window.location.href = data.url;', 'window.__interceptedHref = data.url;');
    await route.fulfill({
      contentType: 'text/javascript',
      body: modifiedJs
    });
  });

  // Open the page once to establish origin and set the cart in localStorage
  await page.goto(`http://127.0.0.1:${PORT}/checkout.html`);
  await page.evaluate(() => {
    localStorage.setItem('bm_cart_v1', JSON.stringify({ "balm-original": 2 }));
  });

  // Load / Reload checkout page to ensure it renders with cart items populated
  await page.goto(`http://127.0.0.1:${PORT}/checkout.html`);
});

When('I check {string}, enter a valid gift message, and submit checkout', async function (checkboxLabel) {
  const checkbox = page.locator('#gift-checkbox');
  await checkbox.check();

  const input = page.locator('#gift-message-input');
  await input.fill("Hope you love this gift! Happy holidays.");

  // Fill in required address fields to submit form successfully
  await page.fill('#name', 'Alex Smith');
  await page.fill('#email', 'alex@example.com');
  await page.fill('#line1', '123 Main St');
  await page.fill('#city', 'San Francisco');
  await page.selectOption('#country', 'US');
  await page.fill('#state', 'CA');
  await page.fill('#zip', '94105');

  // Submit checkout form
  const submitBtn = page.locator('[data-testid="checkout-submit"]');
  await submitBtn.click();

  // Wait for the fetch to complete and our intercepted redirect value to be set
  await page.waitForFunction(() => window.__interceptedHref !== undefined, { timeout: 5000 });
});

Then('the accepted gift message is displayed next to the order total before redirecting to Stripe', async function () {
  const displayEl = page.locator('[data-testid="gift-message-display"]');
  await displayEl.waitFor({ state: 'visible' });
  const text = await displayEl.textContent();
  assert.strictEqual(text.trim(), "Hope you love this gift! Happy holidays.");

  // verify the checkout request payload actually contained the giftMessage
  assert.ok(requestsMade.length > 0, "Expected checkout request to be sent");
  const lastRequest = requestsMade[requestsMade.length - 1];
  assert.strictEqual(lastRequest.giftMessage, "Hope you love this gift! Happy holidays.");

  // verify that redirect actually would have happened
  const redirectedTo = await page.evaluate(() => window.__interceptedHref);
  assert.strictEqual(redirectedTo, "https://checkout.stripe.com/pay/mock_session_abc123");
});

When('I leave the gift option unchecked and submit checkout', async function () {
  const checkbox = page.locator('#gift-checkbox');
  await checkbox.uncheck();

  // Fill in required address fields to submit form successfully
  await page.fill('#name', 'Alex Smith');
  await page.fill('#email', 'alex@example.com');
  await page.fill('#line1', '123 Main St');
  await page.fill('#city', 'San Francisco');
  await page.selectOption('#country', 'US');
  await page.fill('#state', 'CA');
  await page.fill('#zip', '94105');

  // Submit checkout form
  const submitBtn = page.locator('[data-testid="checkout-submit"]');
  await submitBtn.click();

  // Wait for the fetch to complete and our intercepted redirect value to be set
  await page.waitForFunction(() => window.__interceptedHref !== undefined, { timeout: 5000 });
});

Then('the order proceeds without a gift message', async function () {
  const displayEl = page.locator('[data-testid="gift-message-display"]');
  const text = await displayEl.textContent();
  assert.ok(text.trim() === "" || text.trim() === undefined, `Expected display message to be empty, got: ${text}`);

  // verify the checkout request payload actually contained an empty giftMessage
  assert.ok(requestsMade.length > 0, "Expected checkout request to be sent");
  const lastRequest = requestsMade[requestsMade.length - 1];
  assert.strictEqual(lastRequest.giftMessage, "");

  // verify that redirect actually would have happened
  const redirectedTo = await page.evaluate(() => window.__interceptedHref);
  assert.strictEqual(redirectedTo, "https://checkout.stripe.com/pay/mock_session_abc123");
});
