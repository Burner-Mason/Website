const { Given, When, Then, Before, After } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Ensure Playwright knows where preinstalled browsers are located in the sandbox
process.env.PLAYWRIGHT_BROWSERS_PATH = '/ms-playwright';
const { chromium } = require('playwright');

let browser;
let page;

Before({ tags: '@task:theme-and-tokens' }, async function () {
  browser = await chromium.launch({ headless: true });
  page = await browser.newPage();
});

After({ tags: '@task:theme-and-tokens' }, async function () {
  if (browser) {
    await browser.close();
  }
});

Given('I open the Burner Mason storefront homepage on my device', async function () {
  const indexPath = path.resolve(__dirname, '../../docs/index.html');
  assert.ok(fs.existsSync(indexPath), 'index.html must exist');
  
  // Navigate to the file URL
  await page.goto('file://' + indexPath);
});

When('the page loads with the vibrant pop theme and bright accent classes', async function () {
  // Read styles.css to verify custom CSS properties are defined
  const cssPath = path.resolve(__dirname, '../../docs/assets/styles.css');
  assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');

  // Verify Design Tokens are defined in the file
  assert.ok(css.includes('--color-primary: #ff2a75;'), 'Must define --color-primary: #ff2a75;');
  assert.ok(css.includes('--color-secondary: #00f0ff;'), 'Must define --color-secondary: #00f0ff;');
  assert.ok(css.includes('--color-accent: #ffbe0b;'), 'Must define --color-accent: #ffbe0b;');
  assert.ok(css.includes('--color-background: #fff8fc;'), 'Must define --color-background: #fff8fc;');
  assert.ok(css.includes('--color-surface: #ffffff;'), 'Must define --color-surface: #ffffff;');
  assert.ok(css.includes('--color-text: #1a1a1a;'), 'Must define --color-text: #1a1a1a;');
  assert.ok(css.includes('--color-text-muted: #666666;'), 'Must define --color-text-muted: #666666;');
  assert.ok(css.includes('--radius-card: 20px;'), 'Must define --radius-card: 20px;');
  assert.ok(css.includes('--radius-button: 50px;'), 'Must define --radius-button: 50px;');
  assert.ok(css.includes('--shadow-pop: 0 8px 30px rgba(255, 42, 117, 0.2);'), 'Must define --shadow-pop;');
  assert.ok(
    css.includes("--font-family: 'Poppins', system-ui, -apple-system, sans-serif;") || 
    css.includes('--font-family: "Poppins", system-ui, -apple-system, sans-serif;'),
    'Must define --font-family'
  );

  // Verify that the body or root computed style has these variables (they got processed by browser)
  const computedBg = await page.evaluate(() => {
    return getComputedStyle(document.documentElement).getPropertyValue('--color-background').trim();
  });
  assert.strictEqual(computedBg, '#fff8fc', 'Computed --color-background should match');
});

Then('the hero section displays vibrant pop styling classes', async function () {
  const hero = await page.$('[data-testid="hero-section"]');
  assert.ok(hero, 'Hero section with data-testid="hero-section" must exist');

  // Verify visual styled rules for hero (e.g., linear-gradient using primary/accent tokens)
  const cssPath = path.resolve(__dirname, '../../docs/assets/styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');
  assert.ok(
    css.includes('linear-gradient') && css.includes('var(--color-primary)') && css.includes('var(--color-accent)'),
    'Hero section style or stylesheet must define warm pink-to-yellow gradient using primary and accent tokens'
  );
});

Then('the navigation menu displays correctly across viewports', async function () {
  const header = await page.$('[data-testid="navigation"]');
  assert.ok(header, 'Navigation header with data-testid="navigation" must exist');

  const cssPath = path.resolve(__dirname, '../../docs/assets/styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');
  // Verify responsive styling rules exist for header
  assert.ok(css.includes('@media'), 'CSS must define responsive media queries');
  assert.ok(css.includes('.site-header'), 'CSS must style the navigation header (.site-header)');
});

Then('clicking the theme toggle updates the page theme state.', async function () {
  const toggleBtn = await page.$('[data-testid="theme-toggle"]');
  assert.ok(toggleBtn, 'Theme toggle button with data-testid="theme-toggle" must exist');

  // Initial theme state on documentElement
  let currentTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme') || 'light');

  // Click theme toggle
  await toggleBtn.click();

  // Next theme should toggle
  let nextTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  assert.notStrictEqual(currentTheme, nextTheme, 'Theme state must change after click');

  // Choice must be stored in localStorage
  let storedTheme = await page.evaluate(() => localStorage.getItem('bm_theme'));
  assert.strictEqual(storedTheme, nextTheme, 'Theme choice must be saved in localStorage');

  // Click again to toggle back
  await toggleBtn.click();
  let backTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  assert.strictEqual(backTheme, currentTheme, 'Theme state must toggle back after second click');
});
