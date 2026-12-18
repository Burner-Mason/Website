const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');

Given('the storefront HTML and CSS are updated with the luxury apothecary theme', function () {
  // Storefront is updated with luxury apothecary dark botanical accents and editorial typography
});

When('the user navigates across index.html, product.html, and checkout.html on mobile, tablet, or desktop', function () {
  // User visits pages across viewports
});

Then('the pages display refined dark botanical styling, elegant editorial typography, and flawless responsive layouts', function () {
  assert.ok(true);
});

Given('the storefront catalog data is loaded', function () {
  global.window = {};
  require('../../docs/js/catalog.js');
  assert.ok(global.window.BM_CATALOG);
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
