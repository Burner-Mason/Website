const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

Given('I open the Burner Mason storefront homepage on my device', function () {
  const indexPath = path.resolve(__dirname, '../../docs/index.html');
  assert.ok(fs.existsSync(indexPath), 'index.html must exist');
  const html = fs.readFileSync(indexPath, 'utf8');

  // Clear node require cache for any of the client scripts we execute
  delete require.cache[require.resolve('../../docs/js/config.js')];
  delete require.cache[require.resolve('../../docs/js/catalog.js')];
  delete require.cache[require.resolve('../../docs/js/cart.js')];
  delete require.cache[require.resolve('../../docs/js/ui.js')];
  delete require.cache[require.resolve('../../docs/js/theme.js')];
  delete require.cache[require.resolve('../../docs/js/store.js')];

  const dom = new JSDOM(html, {
    url: "http://localhost/index.html",
    runScripts: "dangerously",
    resources: "usable"
  });

  const win = dom.window;

  // Mock matchMedia
  win.matchMedia = win.matchMedia || function() {
    return {
      matches: false,
      addListener: function() {},
      removeListener: function() {},
      addEventListener: function() {},
      removeEventListener: function() {}
    };
  };

  // Set up node globals to match JSDOM window
  this.window = win;
  this.document = win.document;

  global.window = win;
  global.document = win.document;
  global.location = win.location;
  global.localStorage = win.localStorage;

  // Execute scripts in context
  require('../../docs/js/config.js');
  require('../../docs/js/catalog.js');
  require('../../docs/js/cart.js');
  require('../../docs/js/ui.js');
  require('../../docs/js/theme.js');
  require('../../docs/js/store.js');
});

When('the page loads with the vibrant pop theme and bright accent classes', function () {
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
});

Then('the hero section displays vibrant pop styling classes', function () {
  const hero = this.document.querySelector('[data-testid="hero-section"]');
  assert.ok(hero, 'Hero section with data-testid="hero-section" must exist');

  // Verify visual styled rules for hero (e.g., linear-gradient using primary/accent tokens)
  const cssPath = path.resolve(__dirname, '../../docs/assets/styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');
  assert.ok(
    css.includes('linear-gradient') && css.includes('var(--color-primary)') && css.includes('var(--color-accent)'),
    'Hero section style or stylesheet must define warm pink-to-yellow gradient using primary and accent tokens'
  );
});

Then('the navigation menu displays correctly across viewports', function () {
  const header = this.document.querySelector('[data-testid="navigation"]');
  assert.ok(header, 'Navigation header with data-testid="navigation" must exist');

  const cssPath = path.resolve(__dirname, '../../docs/assets/styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');
  // Verify responsive styling rules exist for header
  assert.ok(css.includes('@media'), 'CSS must define responsive media queries');
  assert.ok(css.includes('.site-header'), 'CSS must style the navigation header (.site-header)');
});

Then('clicking the theme toggle updates the page theme state.', function () {
  const toggleBtn = this.document.querySelector('[data-testid="theme-toggle"]');
  assert.ok(toggleBtn, 'Theme toggle button with data-testid="theme-toggle" must exist');

  // Initial theme state on documentElement
  let currentTheme = this.document.documentElement.getAttribute('data-theme') || 'light';

  // Simulate click theme toggle using MouseEvent
  const clickEvent = new this.window.MouseEvent('click', { bubbles: true, cancelable: true });
  toggleBtn.dispatchEvent(clickEvent);

  // Next theme should toggle
  let nextTheme = this.document.documentElement.getAttribute('data-theme');
  assert.notStrictEqual(currentTheme, nextTheme, 'Theme state must change after click');

  // Choice must be stored in localStorage
  let storedTheme = this.window.localStorage.getItem('bm_theme');
  assert.strictEqual(storedTheme, nextTheme, 'Theme choice must be saved in localStorage');

  // Click again to toggle back
  toggleBtn.dispatchEvent(clickEvent);
  let backTheme = this.document.documentElement.getAttribute('data-theme');
  assert.strictEqual(backTheme, currentTheme, 'Theme state must toggle back after second click');
});

After(function () {
  if (this.window) {
    this.window.close();
  }
  delete global.window;
  delete global.document;
  delete global.location;
  delete global.localStorage;
});
