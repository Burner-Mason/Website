const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');

let browser;
let page;

Given('I open the Burner Mason {string} page on a mobile device of 390px width', async function (pageName) {
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  });
  page = await context.newPage();

  const fileName = `${pageName}.html`;
  const filePath = path.resolve(__dirname, `../../docs/${fileName}`);
  await page.goto(`file://${filePath}`);
});

Given('I open the Burner Mason storefront on a mobile device of 390px width', async function () {
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  });
  page = await context.newPage();

  const filePath = path.resolve(__dirname, '../../docs/index.html');
  await page.goto(`file://${filePath}`);
});

When('I view the top navigation menu', async function () {
  const nav = page.locator('[data-testid="navigation"]');
  assert.ok(await nav.isVisible(), 'Navigation bar must be visible');
});

Then('all elements including "About", the theme button, and the Cart are fully visible', async function () {
  const aboutLink = page.locator('header.site-header nav.nav a[href*="about"]');
  const themeToggle = page.locator('[data-testid="theme-toggle"]');
  const cartBtn = page.locator('header.site-header .cart-btn');

  assert.ok(await aboutLink.isVisible(), 'About link must be visible');
  assert.ok(await themeToggle.isVisible(), 'Theme toggle must be visible');
  assert.ok(await cartBtn.isVisible(), 'Cart button must be visible');

  assert.ok(await aboutLink.isEnabled(), 'About link must be enabled');
  assert.ok(await themeToggle.isEnabled(), 'Theme toggle must be enabled');
  assert.ok(await cartBtn.isEnabled(), 'Cart button must be enabled');
});

Then('all navigation menu elements are clickable', async function () {
  const aboutLink = page.locator('header.site-header nav.nav a[href*="about"]');
  const themeToggle = page.locator('[data-testid="theme-toggle"]');
  const cartBtn = page.locator('header.site-header .cart-btn');

  // Playwright's click action with trial: true verifies if an element is visible, enabled,
  // receives events, and is not covered by another element, without actually triggering the click.
  await aboutLink.click({ trial: true });
  await themeToggle.click({ trial: true });
  await cartBtn.click({ trial: true });
});

Then('the page does not scroll horizontally.', async function () {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  
  console.log(`scrollWidth: ${scrollWidth}, clientWidth: ${clientWidth}`);
  assert.ok(scrollWidth <= clientWidth, `Page has horizontal scrolling: scrollWidth (${scrollWidth}) > clientWidth (${clientWidth})`);
});

After(async function () {
  if (browser) {
    await browser.close();
  }
});
