const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const path = require('path');
const http = require('http');
const fs = require('fs');

let server = null;
let browser = null;
let page = null;
const PORT = 4300;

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

Given(/^I have items in my cart totaling \$(\d+)$/, async function (total) {
  await startServer();
  await startBrowser();
  // Go to page first to establish local storage domain
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  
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

Given('my cart is completely empty', async function () {
  await startServer();
  await startBrowser();
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.evaluate(() => {
    localStorage.removeItem("bm_cart_v1");
  });
});

When('I open the cart drawer or view the cart', async function () {
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  const openCartBtn = page.locator('#open-cart');
  if (await openCartBtn.isVisible()) {
    await openCartBtn.click();
  }
});

When('I view the cart', async function () {
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  const openCartBtn = page.locator('#open-cart');
  if (await openCartBtn.isVisible()) {
    await openCartBtn.click();
  }
});

Then(/^the shipping progress container displays "([^"]+)"$/, async function (expectedText) {
  const textEl = page.locator('[data-testid="shipping-progress-text"]');
  await textEl.waitFor({ state: 'visible' });
  const text = await textEl.textContent();
  assert.strictEqual(text.trim(), expectedText);
});

Then('the shipping progress indicator is not displayed', async function () {
  const container = page.locator('[data-testid="shipping-progress-container"]');
  const isHidden = await container.isHidden();
  assert.ok(isHidden, 'The shipping progress container should be hidden or not displayed');
});

Given('my cart has at least one item', async function () {
  await startServer();
  await startBrowser();
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.evaluate(() => {
    localStorage.setItem("bm_cart_v1", JSON.stringify({
      "balm-summer": 1
    }));
  });
  await page.reload();
});

When('I open the cart drawer', async function () {
  const openCartBtn = page.locator('#open-cart');
  await openCartBtn.waitFor({ state: 'visible' });
  await openCartBtn.click();
  const drawer = page.locator('#drawer');
  await drawer.waitFor({ state: 'visible' });
});

Then('an empty cart button with text "Empty cart" is displayed', async function () {
  const btn = page.locator('[data-testid="empty-cart-btn"]');
  await btn.waitFor({ state: 'visible' });
  const text = await btn.textContent();
  assert.strictEqual(text.trim(), "Empty cart");
});

Then('the empty cart button is not displayed', async function () {
  const btn = page.locator('[data-testid="empty-cart-btn"]');
  const isHidden = await btn.isHidden();
  assert.ok(isHidden, "Empty cart button should not be displayed");
});

Given('my cart has at least one item and I am viewing the cart drawer', async function () {
  await startServer();
  await startBrowser();
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.evaluate(() => {
    localStorage.setItem("bm_cart_v1", JSON.stringify({
      "balm-summer": 1
    }));
  });
  await page.reload();
  const openCartBtn = page.locator('#open-cart');
  await openCartBtn.waitFor({ state: 'visible' });
  await openCartBtn.click();
  const drawer = page.locator('#drawer');
  await drawer.waitFor({ state: 'visible' });
});

When('I press the empty cart button', async function () {
  const btn = page.locator('[data-testid="empty-cart-btn"]');
  await btn.waitFor({ state: 'visible' });
  await btn.click();
});

Then('a confirmation prompt appears with text "Remove everything from your cart?"', async function () {
  const prompt = page.locator('[data-testid="empty-cart-prompt"]');
  await prompt.waitFor({ state: 'visible' });
  const text = await prompt.textContent();
  assert.ok(text.includes("Remove everything from your cart?"));
});

Then('two options are shown: "Yes, empty it" and "Keep my items"', async function () {
  const yesBtn = page.locator('[data-testid="empty-cart-yes"]');
  await yesBtn.waitFor({ state: 'visible' });
  const yesText = await yesBtn.textContent();
  assert.strictEqual(yesText.trim(), "Yes, empty it");

  const cancelBtn = page.locator('[data-testid="empty-cart-cancel"]');
  await cancelBtn.waitFor({ state: 'visible' });
  const cancelText = await cancelBtn.textContent();
  assert.strictEqual(cancelText.trim(), "Keep my items");
});

Given('the empty cart confirmation prompt is open', async function () {
  await startServer();
  await startBrowser();
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.evaluate(() => {
    localStorage.setItem("bm_cart_v1", JSON.stringify({
      "balm-summer": 1
    }));
  });
  await page.reload();
  const openCartBtn = page.locator('#open-cart');
  await openCartBtn.waitFor({ state: 'visible' });
  await openCartBtn.click();
  const btn = page.locator('[data-testid="empty-cart-btn"]');
  await btn.waitFor({ state: 'visible' });
  await btn.click();
  const prompt = page.locator('[data-testid="empty-cart-prompt"]');
  await prompt.waitFor({ state: 'visible' });
});

When(/^I press "([^"]+)"$/, async function (buttonText) {
  if (buttonText === "Keep my items") {
    const cancelBtn = page.locator('[data-testid="empty-cart-cancel"]');
    await cancelBtn.waitFor({ state: 'visible' });
    await cancelBtn.click();
  } else if (buttonText === "Yes, empty it") {
    const yesBtn = page.locator('[data-testid="empty-cart-yes"]');
    await yesBtn.waitFor({ state: 'visible' });
    await yesBtn.click();
  } else {
    throw new Error(`Unknown button: ${buttonText}`);
  }
});

Then('the confirmation prompt closes', async function () {
  const prompt = page.locator('[data-testid="empty-cart-prompt"]');
  await prompt.waitFor({ state: 'hidden' });
  const isHidden = await prompt.isHidden();
  assert.ok(isHidden, "Confirmation prompt should be hidden");
});

Then('my cart items remain unchanged', async function () {
  const items = page.locator('[data-testid="cart-item"]');
  const count = await items.count();
  assert.ok(count > 0, "Cart items should remain unchanged");

  const cartValue = await page.evaluate(() => localStorage.getItem("bm_cart_v1"));
  assert.ok(cartValue && cartValue.includes("balm-summer"), "Cart state in localStorage should remain unchanged");
});

Then('every item is removed from my cart', async function () {
  const items = page.locator('[data-testid="cart-item"]');
  // Wait for the items to be detached/removed
  await items.first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  const count = await items.count();
  assert.strictEqual(count, 0, "Cart items should be removed");

  const drawerClass = await page.locator('#drawer').getAttribute('class');
  assert.ok(drawerClass.includes('empty-cart'), "Drawer should have 'empty-cart' class when empty");
});

Then('the cart displays {string}', async function (expectedText) {
  const emptyMsgEl = page.locator('[data-testid="cart-empty-message"]');
  await emptyMsgEl.waitFor({ state: 'visible' });
  const text = await emptyMsgEl.textContent();
  assert.strictEqual(text.trim(), expectedText);
});

Then('the header cart count shows {int}', async function (expectedCount) {
  const countEl = page.locator('[data-testid="header-cart-count"]');
  await countEl.waitFor({ state: 'visible' });
  const text = await countEl.textContent();
  assert.strictEqual(parseInt(text.trim(), 10), expectedCount);
});

Then('the cart remains empty after page reload', async function () {
  await page.reload();
  const emptyMsgEl = page.locator('[data-testid="cart-empty-message"]');
  await emptyMsgEl.waitFor({ state: 'visible' });
  const text = await emptyMsgEl.textContent();
  assert.strictEqual(text.trim(), "Your cart is empty.");

  const items = page.locator('[data-testid="cart-item"]');
  const count = await items.count();
  assert.strictEqual(count, 0, "Cart items should still be removed after reload");

  const cartValue = await page.evaluate(() => localStorage.getItem("bm_cart_v1"));
  assert.ok(!cartValue || cartValue === "{}" || JSON.parse(cartValue) === null, "Cart state in localStorage should be empty");

  const drawerClass = await page.locator('#drawer').getAttribute('class');
  assert.ok(drawerClass.includes('empty-cart'), "Drawer should still have 'empty-cart' class after reload");
});
