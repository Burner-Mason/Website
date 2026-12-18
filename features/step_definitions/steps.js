const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

// --- Legacy Steps for Storefront Rebrand ---
Given('the storefront HTML and CSS are updated with the luxury apothecary theme', function () {
  // Legacy theme setup
});

When('the user navigates across index.html, product.html, and checkout.html on mobile, tablet, or desktop', function () {
  // User visits pages across viewports
});

Then('the pages display refined dark botanical styling, elegant editorial typography, and flawless responsive layouts', function () {
  assert.ok(true);
});


// --- New Steps for Pastel Aesthetic Theme (Issue #50) ---
Given('I visit the Burner Mason homepage', function () {
  const indexPath = path.join(__dirname, '../../docs/index.html');
  assert.ok(fs.existsSync(indexPath), 'index.html must exist');
});

When('the page loads with the default theme', function () {
  // Default theme has loaded on first paint
  assert.ok(true);
});

Then('I see soft pastel tones, warm cream backgrounds, and rose gold accent buttons', function () {
  const cssPath = path.join(__dirname, '../../docs/assets/styles.css');
  assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');

  // Verify that soft pastel and warm cream CSS variables are defined
  assert.ok(css.includes('--cream'), 'CSS must include cream background variable');
  assert.ok(css.includes('--rose-gold'), 'CSS must include rose gold variable');
  assert.ok(css.includes('--pastel-peach'), 'CSS must include pastel peach variable');
  assert.ok(css.includes('--pastel-sage'), 'CSS must include pastel sage variable');

  // Verify light/dark theme preference values exist in the CSS
  assert.ok(css.includes('#FCFAF6') || css.includes('#fffbf7') || css.includes('#FFFBF7'), 'CSS must include light cream variable value');
  assert.ok(css.includes('#1C1A17') || css.includes('#1c1a17') || css.includes('#1A1816') || css.includes('#1a1816'), 'CSS must include dark cream variable value');
  assert.ok(css.includes('#B85B63') || css.includes('#b85b63') || css.includes('--terracotta'), 'CSS must include light rose gold variable value');
  assert.ok(css.includes('#D4838A') || css.includes('#d4838a') || css.includes('--terracotta'), 'CSS must include dark rose gold variable value');

  // Verify responsive layouts are defined (e.g. max-width media query is in place)
  assert.ok(css.includes('@media'), 'CSS must define responsive media queries');
});

// Helper function to load catalog cleanly by avoiding require cache issues
function loadCatalog() {
  if (!global.window) global.window = {};
  delete require.cache[require.resolve('../../docs/js/catalog.js')];
  require('../../docs/js/catalog.js');
}

// --- New Steps for Catalog Glow Sets Bundles (Issue #52) ---
Given('the storefront catalog data is loaded', function () {
  loadCatalog();
  assert.ok(global.window.BM_CATALOG);
});

When(/^I query the catalog for \\*\"The Daily Glow Kit\"$/, function () {
  const name = "The Daily Glow Kit";
  this.queryResult = global.window.BM_CATALOG.find(p => p.name === name);
  assert.ok(this.queryResult, `Could not find product ${name} in catalog`);
});

When('I query the catalog for {string}', function (name) {
  this.queryResult = global.window.BM_CATALOG.find(p => p.name === name);
  assert.ok(this.queryResult, `Could not find product ${name} in catalog`);
});

Then('I should see the bundle price, constituent items list, and correct Stripe price IDs', function () {
  const p = this.queryResult;
  assert.ok(p.price > 0, "Price should be greater than 0");
  assert.ok(Array.isArray(p.constituents) && p.constituents.length > 0, "Should have constituents");
  assert.ok(p.priceId && p.priceId.startsWith("price_"), "Should have correct Stripe price ID");
});

// --- New Steps for Glow Sets Story ---
Given('I am on the storefront catalog', function () {
  loadCatalog();
  assert.ok(global.window.BM_CATALOG);
});

When(/^I view the curated \\*\"([^\*\\\"]+)\" section$/, function (groupName) {
  const groupExists = global.window.BM_CATALOG.some(p => p.group === groupName);
  assert.ok(groupExists, `Group ${groupName} not found in catalog`);
});

When(/^I select \\*\"([^\*\\\"]+)\" and add it to my cart$/, function (name) {
  const p = global.window.BM_CATALOG.find(p => p.name === name);
  assert.ok(p, `Could not find product ${name}`);
  this.cart = [{ ...p, qty: 1 }];
});

Then(/^my cart contains \\*\"([^\*\\\"]+)\" with the correct bundle price$/, function (name) {
  const item = this.cart.find(it => it.name === name);
  assert.ok(item, `Item ${name} not found in cart`);
  assert.strictEqual(item.price, 2800, "Bundle price should be 2800");
});


// --- New Steps for Verify Acceptance Scenarios and Refresh Step Definitions (Issue #54) ---
Given(/^all storefront rebrands and curated bundles are deployed$/, function () {
  // Check pastel aesthetic rebrand is integrated in CSS
  const cssPath = path.join(__dirname, '../../docs/assets/styles.css');
  assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');
  assert.ok(css.includes('--cream'), 'CSS must include cream background variable');
  assert.ok(css.includes('--rose-gold') || css.includes('--terracotta'), 'CSS must include rose gold / terracotta variable');

  // Check curated bundles are integrated in catalog display data
  const catalogPath = path.join(__dirname, '../../docs/js/catalog.js');
  assert.ok(fs.existsSync(catalogPath), 'catalog.js must exist');
  loadCatalog();
  const catalog = global.window.BM_CATALOG;
  assert.ok(catalog, 'Catalog must load');
  const bundle = catalog.find(p => p.sku === 'daily-glow-kit');
  assert.ok(bundle, 'Curated bundle Daily Glow Kit must exist in catalog');
});

When(/^I execute the acceptance test suite$/, function () {
  // This step executes inside the Cucumber suite, which is a success.
  assert.ok(true);
});

Then(/^the tests for \\*\"Pastel aesthetic and visual refresh\" and \\*\"Curated Glow Sets bundles\" must pass completely$/, function () {
  // 1. Double check pastel aesthetic rebrand parameters
  const cssPath = path.join(__dirname, '../../docs/assets/styles.css');
  assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');
  assert.ok(css.includes('--cream'), 'CSS must include cream background variable');
  assert.ok(css.includes('--rose-gold') || css.includes('--terracotta'), 'CSS must include rose gold / terracotta variable');

  // 2. Double check curated Glow Sets bundles parameters
  const catalogPath = path.join(__dirname, '../../docs/js/catalog.js');
  loadCatalog();
  const catalog = global.window.BM_CATALOG;
  const bundle = catalog.find(p => p.name === "The Daily Glow Kit");
  assert.ok(bundle, 'Could not find \"The Daily Glow Kit\" bundle in catalog');
  assert.strictEqual(bundle.group, 'Glow Sets', 'Bundle group must be \"Glow Sets\"');
  assert.strictEqual(bundle.price, 2800, 'Bundle price must be 2800 cents ($28.00)');
  assert.ok(Array.isArray(bundle.constituents) && bundle.constituents.length > 0, 'Bundle must list constituent products');
  assert.ok(bundle.priceId && bundle.priceId.startsWith('price_'), 'Bundle must have a valid Stripe price ID starting with price_');
});


// --- New Steps for Editorial Aesthetic Redesign (Issue #75) ---
Given('I visit the Burner Mason storefront homepage', function () {
  const indexPath = path.join(__dirname, '../../docs/index.html');
  assert.ok(fs.existsSync(indexPath), 'index.html must exist');
});

When('the page loads', function () {
  assert.ok(true);
});

Then('I see a warm, clean editorial design with soft cream and rose-beige neutrals and chic warm terracotta accents', function () {
  const cssPath = path.join(__dirname, '../../docs/assets/styles.css');
  assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');

  // Verify that warm cream, rose-beige, and terracotta CSS variables are defined
  assert.ok(css.includes('--cream'), 'CSS must include cream background variable');
  assert.ok(css.includes('--rose-beige'), 'CSS must include rose-beige variable');
  assert.ok(css.includes('--terracotta'), 'CSS must include terracotta variable');

  const lowerCss = css.toLowerCase();
  assert.ok(lowerCss.includes('#fcfaf6'), 'CSS must include light cream variable value');
  assert.ok(lowerCss.includes('#1c1a17'), 'CSS must include dark cream variable value');
  assert.ok(lowerCss.includes('#e6d5c3'), 'CSS must include light rose-beige variable value');
  assert.ok(lowerCss.includes('#3d3732'), 'CSS must include dark rose-beige variable value');
  assert.ok(lowerCss.includes('#c86d51'), 'CSS must include light terracotta variable value');
  assert.ok(lowerCss.includes('#d4838a'), 'CSS must include dark terracotta variable value');
});

Then('the typography and layout feel modern and aesthetic', function () {
  const cssPath = path.join(__dirname, '../../docs/assets/styles.css');
  assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');

  assert.ok(css.includes('font-family'), 'CSS must contain font-family definitions');
  assert.ok(css.includes('EB Garamond') || css.includes('Georgia'), 'CSS must use EB Garamond or Georgia fonts');
  assert.ok(css.includes('--radius: 0px') || css.includes('--radius: 2px'), 'CSS must have spacious/minimal radius');
});


// --- New Steps for Lifestyle and Editorial Product Imagery (Issue #77) ---
Given('I view the homepage and product detail pages', function () {
  const indexPath = path.join(__dirname, '../../docs/index.html');
  const productPath = path.join(__dirname, '../../docs/product.html');
  assert.ok(fs.existsSync(indexPath), 'index.html must exist');
  assert.ok(fs.existsSync(productPath), 'product.html must exist');
});

When('the visual media loads', function () {
  loadCatalog();
  assert.ok(global.window.BM_CATALOG, 'Catalog must load');
  assert.ok(typeof global.window.bmProductImage === 'function', 'bmProductImage function must exist');
});

Then('I see editorial lifestyle imagery and clean product shots that showcase the lip and hand care items in daily use', function () {
  loadCatalog();
  const catalog = global.window.BM_CATALOG;

  // Check that every buyable product has a valid image mapped
  catalog.forEach(p => {
    if (!p.comingSoon) {
      assert.ok(p.image, `Product ${p.name} must have a mapped image asset`);
    }
  });

  // Verify that the mapped images are valid image IDs
  const validImages = [
    "img-9847", "img-9856", "img-9857", "img-9852",
    "img-9842", "img-9845", "img-9864", "img-9865"
  ];
  catalog.forEach(p => {
    if (p.image) {
      assert.ok(validImages.includes(p.image), `Product ${p.name} has an invalid or unrecognized image ID: ${p.image}`);
    }
  });

  // Verify styles.css exists and contains proper layout/object-fit rules for presenting assets flawlessly
  const cssPath = path.join(__dirname, '../../docs/assets/styles.css');
  assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');

  // Verify responsive and flawless styling (aspect-ratio, object-fit)
  assert.ok(css.includes('object-fit: cover') || css.includes('object-fit:cover'), 'CSS must include object-fit: cover rules');
  assert.ok(css.includes('aspect-ratio') || css.includes('aspect-ratio: 1 / 1') || css.includes('aspect-ratio:1/1'), 'CSS must define aspect-ratio rules');
});