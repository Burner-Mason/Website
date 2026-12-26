const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const path = require('path');
const http = require('http');
const fs = require('fs');

let server = null;
let browser = null;
let page = null;
let capturedCheckoutPayload = null;

const PORT = 4172;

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
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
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

  // Set up mock window.Stripe before the page loads
  await page.addInitScript(() => {
    window.Stripe = function() {
      return {
        elements: function() {
          return {
            create: function() {
              return {
                mount: function() {},
                on: function() {}
              };
            },
            submit: async function() {
              return { error: null };
            }
          };
        }
      };
    };
  });

  // Mock network requests
  await page.route('**', async (route) => {
    const url = route.request().url();
    if (url.includes('bm-fn-rates')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          rates: [
            { id: "rate_123", label: "Standard Shipping", amount: 500, eta: "3-5 days" }
          ]
        })
      });
    } else if (url.includes('bm-fn-checkout')) {
      const request = route.request();
      if (request.method() === 'POST') {
        const postData = JSON.parse(request.postData() || '{}');
        capturedCheckoutPayload = postData;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            url: `http://localhost:${PORT}/checkout.html#stripe`,
            amount: 3299,
            giftMessage: postData.giftMessage || ""
          })
        });
      } else {
        await route.continue();
      }
    } else {
      await route.continue();
    }
  });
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
  capturedCheckoutPayload = null;
});

Given('I am on the checkout page with items in my cart', async function () {
  await startServer();
  await startBrowser();

  // Go to page first to establish local storage domain
  await page.goto(`http://localhost:${PORT}/checkout.html`);

  // Set the cart items in localStorage
  await page.evaluate(() => {
    localStorage.setItem('bm_cart_v1', JSON.stringify({ "balm-original": 2 }));
  });

  // Reload page to reflect cart contents
  await page.goto(`http://localhost:${PORT}/checkout.html`);
});

When('I check "This is a gift", enter a valid gift message, and submit checkout', async function () {
  // 1. Check "This is a gift" checkbox
  const checkbox = page.locator('[data-testid="gift-checkbox"]');
  await checkbox.waitFor({ state: 'visible' });
  await checkbox.check();

  // 2. Fill in the gift message input
  const input = page.locator('[data-testid="gift-message-input"]');
  await input.waitFor({ state: 'visible' });
  await input.fill("Hope you love this gift! Happy holidays.");

  // 3. Fill in required address details
  await page.locator('#name').fill("Alex Smith");
  await page.locator('#email').fill("alex@example.com");
  await page.locator('#line1').fill("123 Main St");
  await page.locator('#city').fill("San Francisco");
  await page.locator('#state').fill("CA");
  await page.locator('#zip').fill("94105");

  // 4. Click submit and wait for checkout response to be processed
  const submitBtn = page.locator('[data-testid="checkout-submit"]');
  await submitBtn.click();

  // Wait for the URL to hash-navigate to #stripe
  await page.waitForURL(/#stripe/);
});

Then('the accepted gift message is displayed next to the order total before redirecting to Stripe', async function () {
  const displayEl = page.locator('[data-testid="gift-message-display"]');
  await displayEl.waitFor({ state: 'visible' });
  const text = await displayEl.textContent();

  // Handle both our beautifully styled nested span and the fallback raw text
  const hasSpan = await displayEl.locator('#gift-message-text').count() > 0;
  if (hasSpan) {
    const spanText = await displayEl.locator('#gift-message-text').textContent();
    assert.strictEqual(spanText.trim(), "Hope you love this gift! Happy holidays.");
  } else {
    assert.ok(text.includes("Hope you love this gift! Happy holidays."), `Expected display to include the gift message, got: ${text}`);
  }

  assert.ok(capturedCheckoutPayload, "Expected a checkout request payload to be captured");
  assert.strictEqual(capturedCheckoutPayload.giftMessage, "Hope you love this gift! Happy holidays.");
});

When('I leave the gift option unchecked and submit checkout', async function () {
  // 1. Ensure "This is a gift" checkbox is unchecked
  const checkbox = page.locator('[data-testid="gift-checkbox"]');
  await checkbox.waitFor({ state: 'visible' });
  await checkbox.uncheck();

  // 2. Fill in required address details
  await page.locator('#name').fill("Alex Smith");
  await page.locator('#email').fill("alex@example.com");
  await page.locator('#line1').fill("123 Main St");
  await page.locator('#city').fill("San Francisco");
  await page.locator('#state').fill("CA");
  await page.locator('#zip').fill("94105");

  // 3. Click submit and wait for redirection
  const submitBtn = page.locator('[data-testid="checkout-submit"]');
  await submitBtn.click();

  // Wait for redirection
  await page.waitForURL(/#stripe/);
});

Then('the order proceeds without a gift message', async function () {
  const displayEl = page.locator('[data-testid="gift-message-display"]');
  const text = await displayEl.textContent();
  assert.ok(text === "" || text === undefined || text === null || text.trim() === "", `Expected empty gift message display, got: ${text}`);

  assert.ok(capturedCheckoutPayload, "Expected a checkout request payload to be captured");
  assert.strictEqual(capturedCheckoutPayload.giftMessage, "");
});
