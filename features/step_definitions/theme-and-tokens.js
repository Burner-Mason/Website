const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

let dom;
let window;
let document;

Given('I open the Burner Mason storefront homepage on my device', function () {
  const htmlPath = path.resolve(__dirname, '../../docs/index.html');
  assert.ok(fs.existsSync(htmlPath), 'index.html must exist');
  const html = fs.readFileSync(htmlPath, 'utf8');

  dom = new JSDOM(html, {
    url: "http://localhost/index.html",
    runScripts: "dangerously",
    resources: "usable"
  });

  window = dom.window;
  document = window.document;

  // Mock matchMedia inside JSDOM window
  window.matchMedia = window.matchMedia || function(query) {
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

  // Evaluate each script in the JSDOM window context sequentially
  const scripts = [
    'js/config.js',
    'js/catalog.js',
    'js/cart.js',
    'js/ui.js',
    'js/theme.js',
    'js/store.js'
  ];

  scripts.forEach(scr => {
    const scrPath = path.resolve(__dirname, '../../docs', scr);
    const code = fs.readFileSync(scrPath, 'utf8');
    window.eval(code);
  });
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

  let currentTheme = window.document.documentElement.getAttribute('data-theme') || 'light';
  
  // Trigger click
  toggleBtn.click();

  let nextTheme = window.document.documentElement.getAttribute('data-theme');
  assert.notStrictEqual(currentTheme, nextTheme, 'Theme state must change');

  let storedTheme = window.localStorage.getItem('bm_theme');
  assert.strictEqual(storedTheme, nextTheme, 'Theme must be saved in localStorage');

  toggleBtn.click();
  let backTheme = window.document.documentElement.getAttribute('data-theme') || 'light';
  assert.strictEqual(backTheme, currentTheme, 'Theme must toggle back');
});
