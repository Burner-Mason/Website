const { Given, When, Then, BeforeAll, AfterAll, Before, After } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');

let server;
const PORT = 4100;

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

let browser;
let page;

async function initPlaywright() {
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, // Mobile phone size
    isMobile: true
  });
  page = await context.newPage();
  global.page = page;
  global.context = context;
  global.browser = browser;
}

async function closePlaywright() {
  if (page) await page.close();
  if (browser) await browser.close();
  global.page = null;
  global.context = null;
  global.browser = null;
}

Before({ tags: '@task:product-detail-page or @task:product-page-titles or @task:product-page-descriptions or @story:product-detail-page-update or @task:product-page-card-styling or @task:product-ingredients-dynamic or @task:recently-viewed-products or @story:recently-viewed-products' }, initPlaywright);
After({ tags: '@task:product-detail-page or @task:product-page-titles or @task:product-page-descriptions or @story:product-detail-page-update or @task:product-page-card-styling or @task:product-ingredients-dynamic or @task:recently-viewed-products or @story:recently-viewed-products' }, closePlaywright);

Given('I navigate to a product detail page for a specific item', async function () {
  await page.goto(`http://127.0.0.1:${PORT}/product.html?sku=balm-summer`, { waitUntil: 'domcontentloaded' });
});

When('the product detail view loads', async function () {
  await page.waitForSelector('#p-name');
  const nameText = await page.textContent('#p-name');
  assert.strictEqual(nameText, 'Summer Balm', 'Should display Summer Balm product name');
});

Then('the product description container displays honest ingredient listings and benefit highlights', async function () {
  const blurb = page.locator('[data-testid="product-blurb"]');
  await blurb.waitFor();
  const text = await blurb.innerText();
  const textLower = text.toLowerCase();
  
  // Check for ingredients (coconut oil, candelilla wax, shea butter)
  assert.ok(
    textLower.includes('candelilla wax') ||
    textLower.includes('shea butter') ||
    textLower.includes('coconut oil'),
    'Description must contain ingredients like candelilla wax, shea butter, coconut oil'
  );
});

Then('product imagery renders within the image gallery', async function () {
  const gallery = page.locator('[data-testid="product-image-gallery"]');
  await gallery.waitFor();
  
  // Check that there is at least one image inside
  const imgs = gallery.locator('img');
  const count = await imgs.count();
  assert.ok(count > 0, 'Image gallery must contain at least one product image');
  
  // Let's check that we have summer-balm-scale or product-balm SVG
  const html = await gallery.innerHTML();
  assert.ok(
    html.includes('product-balm') || html.includes('summer-balm-scale'),
    'Image gallery must render appropriate product imagery'
  );
});

Then('I can interact with the product detail page add to cart button.', async function () {
  const cartBtn = page.locator('[data-testid="pdp-add-to-cart"]');
  await cartBtn.waitFor();
  
  const initialCount = await page.textContent('#cart-count');
  assert.strictEqual(initialCount.trim(), '0', 'Cart count should initially be 0');
  
  await cartBtn.click();
  
  // Wait for cart-count to update to 1
  await page.waitForFunction(() => {
    const el = document.getElementById('cart-count');
    return el && el.textContent.trim() === '1';
  }, { timeout: 3000 });
  
  const nextCount = await page.textContent('#cart-count');
  assert.strictEqual(nextCount.trim(), '1', 'Cart count should update to 1 after clicking add to cart');
});

Given('I navigate to the product detail page for {string}', async function (productName) {
  let sku;
  if (productName === "Winter Balm") {
    sku = "balm-winter";
  } else if (productName === "Summer Balm") {
    sku = "balm-summer";
  } else if (productName === "Balm") {
    sku = "balm-original";
  } else {
    sku = productName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  }
  await page.goto(`http://127.0.0.1:${PORT}/product.html?sku=${sku}`, { waitUntil: 'domcontentloaded' });
});

When('the product loads successfully from the catalog', async function () {
  await page.waitForSelector('#product-detail');
});

Then('the browser title is {string}', async function (expectedTitle) {
  const title = await page.title();
  assert.strictEqual(title, expectedTitle);
});

Given('I navigate to the product detail page with an invalid product ID', async function () {
  await page.goto(`http://127.0.0.1:${PORT}/product.html?sku=invalid-sku-123`, { waitUntil: 'domcontentloaded' });
});

When('the catalog cannot find the product', async function () {
  await page.waitForSelector('#product-notfound');
});

Then('the browser title remains {string}', async function (expectedTitle) {
  const title = await page.title();
  assert.strictEqual(title, expectedTitle);
});

Then('the page\'s meta description is set to that product\'s description from the catalog', async function () {
  const expectedDesc = "A softer, ultra-moisturizing blend of sweet almond oil and shea butter that glides on easily, even when the cold starts biting.";
  const metaDescription = await page.locator('meta[name="description"]').getAttribute('content');
  assert.strictEqual(metaDescription, expectedDesc);
});

Then('the page\'s meta description remains {string}', async function (expectedDesc) {
  const metaDescription = await page.locator('meta[name="description"]').getAttribute('content');
  assert.strictEqual(metaDescription, expectedDesc);
});

Given('I navigate to the Summer Balm product page', async function () {
  await page.goto(`http://127.0.0.1:${PORT}/product.html?sku=balm-summer`, { waitUntil: 'domcontentloaded' });
});

Then('the main product detail container is styled as a clear white card with a pop drop shadow', async function () {
  const container = page.locator('#product-detail');
  await container.waitFor();

  // 1. Verify it has var(--color-surface) or similar white background
  const bg = await container.evaluate(el => window.getComputedStyle(el).backgroundColor);
  // var(--color-surface) evaluates to rgb(255, 255, 255) / #ffffff (light mode default in tests)
  assert.strictEqual(bg, 'rgb(255, 255, 255)', 'Background should be clear white');

  // 2. Verify border-radius: var(--radius-card) -> 20px
  const borderRadius = await container.evaluate(el => window.getComputedStyle(el).borderRadius);
  assert.strictEqual(borderRadius, '20px', 'Border radius should be 20px');

  // 3. Verify padding is 50px on desktop/standard or is at least present
  await page.setViewportSize({ width: 1440, height: 900 });

  const desktopPadding = await container.evaluate(el => window.getComputedStyle(el).padding);
  assert.strictEqual(desktopPadding, '50px', 'Desktop padding should be 50px');

  // 4. Verify box-shadow: var(--shadow-pop)
  const shadow = await container.evaluate(el => window.getComputedStyle(el).boxShadow);
  assert.ok(shadow && shadow !== 'none' && (shadow.includes('rgb(255, 42, 117)') || shadow.includes('rgba(255, 42, 117')), 'Should have a pop pink drop shadow');
});

Then('the product image gallery with data-testid "product-image-gallery" is fully functional', async function () {
  const gallery = page.locator('[data-testid="product-image-gallery"]');
  await gallery.waitFor();

  // Find thumbnail buttons
  const thumbs = gallery.locator('.thumb-btn');
  const count = await thumbs.count();
  assert.ok(count > 1, 'Should have multiple product thumbnail buttons');

  // Let's click the second thumbnail button
  const secondThumb = thumbs.nth(1);
  await secondThumb.click();

  // Check that it gets the active class and aria-pressed is true
  const isActive = await secondThumb.evaluate(el => el.classList.contains('active'));
  assert.ok(isActive, 'The clicked thumbnail should have active class');

  const ariaPressed = await secondThumb.getAttribute('aria-pressed');
  assert.strictEqual(ariaPressed, 'true', 'The clicked thumbnail should have aria-pressed="true"');

  // Check that the main image's src updated to the second image src
  const mainImg = gallery.locator('#gallery-main');
  const mainImgSrc = await mainImg.getAttribute('src');
  assert.ok(mainImgSrc.includes('assets/product-balm-in-hand.svg'), 'The main gallery image should update to the second thumbnail image');
});

Then('the add-to-cart button with data-testid "pdp-add-to-cart" is responsive and styled as a pop button', async function () {
  const button = page.locator('[data-testid="pdp-add-to-cart"]');
  await button.waitFor();

  // Resize back to mobile to test responsiveness
  await page.setViewportSize({ width: 390, height: 844 });

  // 1. Check border-radius: var(--radius-button) -> 50px
  const borderRadius = await button.evaluate(el => window.getComputedStyle(el).borderRadius);
  assert.strictEqual(borderRadius, '50px', 'Button border radius should be 50px (pill-shaped)');

  // 2. Check box shadow exists and is pop shadow
  const shadow = await button.evaluate(el => window.getComputedStyle(el).boxShadow);
  assert.ok(shadow && shadow !== 'none', 'Button should have a pop shadow');

  // 3. Check responsiveness: it shouldn't cause horizontal scroll, and its width fits within viewport
  const isResponsive = await button.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.width <= window.innerWidth;
  });
  assert.ok(isResponsive, 'Button must be responsive and within viewport limits');

  // 4. Verify background is transparent/none, color is primary (pink), and border is 2px solid primary
  const color = await button.evaluate(el => window.getComputedStyle(el).color);
  assert.strictEqual(color, 'rgb(255, 42, 117)', 'Button text color should be vibrant pink');

  const borderWidth = await button.evaluate(el => window.getComputedStyle(el).borderWidth);
  assert.strictEqual(borderWidth, '2px', 'Button border should be 2px thick');

  const borderColor = await button.evaluate(el => window.getComputedStyle(el).borderColor);
  assert.strictEqual(borderColor, 'rgb(255, 42, 117)', 'Button border should be vibrant pink');
});

When('the product detail page loads', async function () {
  await page.waitForSelector('#product-detail');
  await page.waitForSelector('#p-name');
});

Then('the ingredients box with data-testid "product-ingredients" is visible and highlighted', async function () {
  const box = page.locator('[data-testid="product-ingredients"]');
  await box.waitFor();

  const isVisible = await box.isVisible();
  assert.ok(isVisible, 'Ingredients box should be visible');

  // Verify styling
  const bg = await box.evaluate(el => window.getComputedStyle(el).backgroundColor);
  assert.strictEqual(bg, 'rgb(255, 249, 230)', 'Background color must be soft yellow (#fff9e6)');

  const borderStyle = await box.evaluate(el => window.getComputedStyle(el).borderStyle);
  assert.strictEqual(borderStyle, 'dashed', 'Border style must be dashed');

  const borderColor = await box.evaluate(el => window.getComputedStyle(el).borderColor);
  assert.strictEqual(borderColor, 'rgb(255, 190, 11)', 'Border color must be sunny yellow (#ffbe0b)');

  const borderWidth = await box.evaluate(el => window.getComputedStyle(el).borderWidth);
  assert.strictEqual(borderWidth, '2px', 'Border width must be 2px');

  const borderRadius = await box.evaluate(el => window.getComputedStyle(el).borderRadius);
  assert.strictEqual(borderRadius, '16px', 'Border radius must be 16px');

  const padding = await box.evaluate(el => window.getComputedStyle(el).padding);
  assert.strictEqual(padding, '24px', 'Padding must be 24px');
});

Then('the ingredients box with data-testid "product-ingredients" contains the text {string}', async function (expectedText) {
  const box = page.locator('[data-testid="product-ingredients"]');
  await box.waitFor();
  const text = await box.innerText();
  assert.ok(text.includes(expectedText), `Ingredients box must contain text: "${expectedText}". Found: "${text}"`);
});

Then('the ingredients box contains the text {string}', async function (expectedText) {
  const box = page.locator('[data-testid="product-ingredients"]');
  await box.waitFor();
  const text = await box.innerText();
  assert.ok(text.includes(expectedText), `Ingredients box must contain text: "${expectedText}". Found: "${text}"`);
});
