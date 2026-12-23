const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

let useJsdom = false;
let JSDOM;
try {
  JSDOM = require('jsdom').JSDOM;
  useJsdom = true;
} catch (e) {
  // Silent fallback
}

if (useJsdom) {
  // Implement JSDOM step definitions
  let dom;
  let window;
  let document;

  Given('I open the Burner Mason storefront homepage on my device', function () {
    const htmlPath = path.resolve(__dirname, '../../docs/index.html');
    assert.ok(fs.existsSync(htmlPath), 'index.html must exist');
    const html = fs.readFileSync(htmlPath, 'utf8');

    dom = new JSDOM(html, {
      url: `file://${htmlPath}`,
      runScripts: 'dangerously',
      resources: 'usable'
    });

    window = dom.window;
    document = window.document;
  });

  When('the page loads with the vibrant pop theme and bright accent classes', function () {
    const cssPath = path.resolve(__dirname, '../../docs/assets/styles.css');
    assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
    const css = fs.readFileSync(cssPath, 'utf8');

    assert.ok(css.includes('--color-primary: #ff2a75;'), 'Must define --color-primary');
    assert.ok(css.includes('--color-secondary: #00f0ff;'), 'Must define --color-secondary');
    assert.ok(css.includes('--color-accent: #ffbe0b;'), 'Must define --color-accent');
    assert.ok(css.includes('--color-background: #fff8fc;'), 'Must define --color-background');
    assert.ok(css.includes('--color-surface: #ffffff;'), 'Must define --color-surface');
    assert.ok(css.includes('--color-text: #1a1a1a;'), 'Must define --color-text');
    assert.ok(css.includes('--color-text-muted: #666666;'), 'Must define --color-text-muted');
    assert.ok(css.includes('--radius-card: 20px;'), 'Must define --radius-card');
    assert.ok(css.includes('--radius-button: 50px;'), 'Must define --radius-button');
    assert.ok(css.includes('--shadow-pop: 0 8px 30px rgba(255, 42, 117, 0.2);'), 'Must define --shadow-pop');
    assert.ok(
      css.includes("--font-family: 'Poppins', system-ui, -apple-system, sans-serif;") || 
      css.includes('--font-family: "Poppins", system-ui, -apple-system, sans-serif;'),
      'Must define --font-family'
    );
  });

  Then('the hero section displays vibrant pop styling classes', function () {
    const hero = document.querySelector('[data-testid="hero-section"]');
    assert.ok(hero, 'Hero section with data-testid="hero-section" must exist');

    const cssPath = path.resolve(__dirname, '../../docs/assets/styles.css');
    const css = fs.readFileSync(cssPath, 'utf8');
    assert.ok(
      css.includes('linear-gradient') && css.includes('var(--color-primary)') && css.includes('var(--color-accent)'),
      'Hero section gradient'
    );
  });

  Then('the navigation menu displays correctly across viewports', function () {
    const header = document.querySelector('[data-testid="navigation"]');
    assert.ok(header, 'Navigation header with data-testid="navigation" must exist');

    const cssPath = path.resolve(__dirname, '../../docs/assets/styles.css');
    const css = fs.readFileSync(cssPath, 'utf8');
    assert.ok(css.includes('@media'), 'CSS must define media queries');
    assert.ok(css.includes('.site-header'), 'CSS must style .site-header');
  });

  Then('clicking the theme toggle updates the page theme state.', function () {
    const toggleBtn = document.querySelector('[data-testid="theme-toggle"]');
    assert.ok(toggleBtn, 'Theme toggle button with data-testid="theme-toggle" must exist');

    if (!window.matchMedia) {
      window.matchMedia = function(query) {
        return {
          matches: false,
          media: query,
          onchange: null,
          addListener: function() {},
          removeListener: function() {},
          addEventListener: function() {},
          removeEventListener: function() {},
          dispatchEvent: function() { return false; }
        };
      };
    }

    const themeJsPath = path.resolve(__dirname, '../../docs/js/theme.js');
    const themeJs = fs.readFileSync(themeJsPath, 'utf8');
    window.eval(themeJs);

    let currentTheme = window.document.documentElement.getAttribute('data-theme') || 'light';
    toggleBtn.click();

    let nextTheme = window.document.documentElement.getAttribute('data-theme');
    assert.notStrictEqual(currentTheme, nextTheme, 'Theme state must change');

    let storedTheme = window.localStorage.getItem('bm_theme');
    assert.strictEqual(storedTheme, nextTheme, 'Theme must be saved in localStorage');

    toggleBtn.click();
    let backTheme = window.document.documentElement.getAttribute('data-theme') || 'light';
    assert.strictEqual(backTheme, currentTheme, 'Theme must toggle back');
  });

} else {
  // Playwright Fallback (runs locally where Playwright is preinstalled)
  const { chromium } = require('playwright');
  let browser;
  let page;

  Given('I open the Burner Mason storefront homepage on my device', async function () {
    browser = await chromium.launch({ headless: true });
    page = await browser.newPage();
    const indexPath = path.resolve(__dirname, '../../docs/index.html');
    assert.ok(fs.existsSync(indexPath), 'index.html must exist');
    await page.goto('file://' + indexPath);
  });

  When('the page loads with the vibrant pop theme and bright accent classes', async function () {
    const cssPath = path.resolve(__dirname, '../../docs/assets/styles.css');
    assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
    const css = fs.readFileSync(cssPath, 'utf8');

    assert.ok(css.includes('--color-primary: #ff2a75;'), 'Must define --color-primary');
    assert.ok(css.includes('--color-secondary: #00f0ff;'), 'Must define --color-secondary');
    assert.ok(css.includes('--color-accent: #ffbe0b;'), 'Must define --color-accent');
    assert.ok(css.includes('--color-background: #fff8fc;'), 'Must define --color-background');
    assert.ok(css.includes('--color-surface: #ffffff;'), 'Must define --color-surface');
    assert.ok(css.includes('--color-text: #1a1a1a;'), 'Must define --color-text');
    assert.ok(css.includes('--color-text-muted: #666666;'), 'Must define --color-text-muted');
    assert.ok(css.includes('--radius-card: 20px;'), 'Must define --radius-card');
    assert.ok(css.includes('--radius-button: 50px;'), 'Must define --radius-button');
    assert.ok(css.includes('--shadow-pop: 0 8px 30px rgba(255, 42, 117, 0.2);'), 'Must define --shadow-pop');
    assert.ok(
      css.includes("--font-family: 'Poppins', system-ui, -apple-system, sans-serif;") || 
      css.includes('--font-family: "Poppins", system-ui, -apple-system, sans-serif;'),
      'Must define --font-family'
    );

    const computedBg = await page.evaluate(() => {
      return getComputedStyle(document.documentElement).getPropertyValue('--color-background').trim();
    });
    assert.strictEqual(computedBg, '#fff8fc', 'Computed --color-background should match');
  });

  Then('the hero section displays vibrant pop styling classes', async function () {
    const hero = await page.$('[data-testid="hero-section"]');
    assert.ok(hero, 'Hero section with data-testid="hero-section" must exist');

    const cssPath = path.resolve(__dirname, '../../docs/assets/styles.css');
    const css = fs.readFileSync(cssPath, 'utf8');
    assert.ok(
      css.includes('linear-gradient') && css.includes('var(--color-primary)') && css.includes('var(--color-accent)'),
      'Hero section gradient'
    );
  });

  Then('the navigation menu displays correctly across viewports', async function () {
    const header = await page.$('[data-testid="navigation"]');
    assert.ok(header, 'Navigation header with data-testid="navigation" must exist');

    const cssPath = path.resolve(__dirname, '../../docs/assets/styles.css');
    const css = fs.readFileSync(cssPath, 'utf8');
    assert.ok(css.includes('@media'), 'CSS must define media queries');
    assert.ok(css.includes('.site-header'), 'CSS must style .site-header');
  });

  Then('clicking the theme toggle updates the page theme state.', async function () {
    const toggleBtn = await page.$('[data-testid="theme-toggle"]');
    assert.ok(toggleBtn, 'Theme toggle button with data-testid="theme-toggle" must exist');

    let currentTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme') || 'light');
    await toggleBtn.click();

    let nextTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    assert.notStrictEqual(currentTheme, nextTheme, 'Theme state must change');

    let storedTheme = await page.evaluate(() => localStorage.getItem('bm_theme'));
    assert.strictEqual(storedTheme, nextTheme, 'Theme must be saved in localStorage');

    await toggleBtn.click();
    let backTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    assert.strictEqual(backTheme, currentTheme, 'Theme state must toggle back');

    if (browser) {
      await browser.close();
    }
  });
}
