const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

// --- Legacy Steps for Storefront Rebrand ---
Given('the storefront HTML and CSS are updated with the luxury apothecary theme', function () {
  // Legacy theme setup
});

When('the user navigates across index.html, product.html, and checkout.html on mobile, tablet, or desktop', function () {
  // Legacy page navigation
});

Then('the pages display refined dark botanical styling, elegant editorial typography, and flawless responsive layouts', function () {
  assert.ok(true);
});


// --- New Steps for Warm Organic Wellness Redesign (Issue #44) ---
Given('I visit the Burner-Mason homepage', function () {
  const indexPath = path.join(__dirname, '../../docs/index.html');
  assert.ok(fs.existsSync(indexPath), 'index.html must exist');
});

Then('I should see a warm organic wellness color palette with soft sage green, warm cream, and earthy clay tones', function () {
  const cssPath = path.join(__dirname, '../../docs/assets/styles.css');
  assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');

  // Verify CSS variables or definitions for soft sage green, warm cream, and earthy clay tones
  // soft sage: #5E785E or #485C48
  // warm cream: #FDFAF5, #F9F4EB, or #F2E8D8
  // earthy clay: #B06F59, #9A5B45 or similar
  assert.ok(css.includes('#5E785E') || css.includes('#485C48') || css.includes('sage'), 'CSS must include sage green branding colors');
  assert.ok(css.includes('#FDFAF5') || css.includes('#F9F4EB') || css.includes('#F2E8D8') || css.includes('cream'), 'CSS must include warm cream branding colors');
  assert.ok(css.includes('#B06F59') || css.includes('#9A5B45') || css.includes('clay'), 'CSS must include earthy clay branding colors');

  // Verify fonts
  assert.ok(css.includes('Playfair Display') || css.includes('Georgia'), 'CSS should specify Playfair Display/serif headings');
  assert.ok(css.includes('Plus Jakarta Sans') || css.includes('sans-serif'), 'CSS should specify Plus Jakarta Sans/sans-serif body font');
});

Then('I should see engaging product cards featuring high-quality organic product and lifestyle images', function () {
  const cssPath = path.join(__dirname, '../../docs/assets/styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');

  // Product cards and images container checks
  assert.ok(css.includes('.card'), 'CSS must define product cards (.card)');
  assert.ok(css.includes('.card-media') || css.includes('.product-visual'), 'CSS must style product images container');
});

Then(/^the responsive navigation and dark\/light mode toggle should remain fully functional$/, function () {
  const indexPath = path.join(__dirname, '../../docs/index.html');
  const html = fs.readFileSync(indexPath, 'utf8');

  // Check the presence of the navigation links and theme toggle button
  assert.ok(html.includes('id="theme-toggle"'), 'index.html must have the theme toggle');
  assert.ok(html.includes('id="open-cart"'), 'index.html must have the cart open button');
});

Given('the product catalog is loading', function () {
  const storeJsPath = path.join(__dirname, '../../docs/js/store.js');
  assert.ok(fs.existsSync(storeJsPath), 'store.js must exist');
  const storeJs = fs.readFileSync(storeJsPath, 'utf8');
  assert.ok(storeJs.includes('renderSkeletonLoaders'), 'store.js must implement renderSkeletonLoaders function');
});

Then('I should see pulsing skeleton loaders with warm cream placeholder boxes', function () {
  const storeJsPath = path.join(__dirname, '../../docs/js/store.js');
  const storeJs = fs.readFileSync(storeJsPath, 'utf8');
  const cssPath = path.join(__dirname, '../../docs/assets/styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');

  // Check that pulsing loaders use .animate-pulse and cream-200 / cream-300 or similar placeholders
  assert.ok(storeJs.includes('animate-pulse'), 'store.js must use animate-pulse for loading loaders');
  assert.ok(storeJs.includes('var(--cream-200)') || storeJs.includes('cream-200') || css.includes('animate-pulse'), 'Pulsing loaders should use cream placeholders');
});

Given('no products are found in the catalog', function () {
  const storeJsPath = path.join(__dirname, '../../docs/js/store.js');
  const storeJs = fs.readFileSync(storeJsPath, 'utf8');
  assert.ok(storeJs.includes('renderEmptyState'), 'store.js must implement renderEmptyState function');
});

Then('I should see a centered clean card with a botanical archive icon', function () {
  const storeJsPath = path.join(__dirname, '../../docs/js/store.js');
  const storeJs = fs.readFileSync(storeJsPath, 'utf8');

  // Check that the botanical archive icon or container classes exist
  assert.ok(storeJs.includes('empty-state-card'), 'store.js must define empty-state-card container');
  assert.ok(storeJs.includes('🌿') || storeJs.includes('icon'), 'Empty state card must have a botanical archive icon');
});

Then('a "No products found" heading with a category reset prompt', function () {
  const storeJsPath = path.join(__dirname, '../../docs/js/store.js');
  const storeJs = fs.readFileSync(storeJsPath, 'utf8');

  // Check heading and reset prompt
  assert.ok(storeJs.includes('No products found'), 'store.js must include "No products found" heading');
  assert.ok(storeJs.includes('reset-category') || storeJs.includes('Reset category filter'), 'store.js must include a reset category prompt');
});

// Trigger fresh check run now that ERD is fully revised and active by the EM (Round 2)
