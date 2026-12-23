const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

// Helper to clean testid strings (e.g. "@testid:glow-bundles-section" -> "glow-bundles-section")
function parseTestId(id) {
  return id.replace(/^@testid:/, '').replace(/^"|\"$/g, '');
}

When('I view the curated {string} section {string}', function (sectionName, testid) {
  const cleanId = parseTestId(testid);
  const indexPath = path.join(__dirname, '../../docs/index.html');
  const indexHtml = fs.readFileSync(indexPath, 'utf8');

  // Verify elements in JSDOM context
  const domOpts = {
    url: "http://localhost/index.html",
    runScripts: "dangerously",
    resources: "usable"
  };
  const jsdom = new JSDOM(indexHtml, domOpts);
  const win = jsdom.window;

  // Set up globals so loaded scripts can register correctly
  global.window = win;
  global.document = win.document;
  global.location = win.location;
  global.localStorage = win.localStorage;
  global.bmMoney = (cents) => "$" + (cents / 100).toFixed(2).replace(/\.00$/, "");

  // Override Node globals with JSDOM counterparts so dispatcher works without type mismatch errors
  global.Event = win.Event;
  global.CustomEvent = win.CustomEvent;
  global.MouseEvent = win.MouseEvent;

  // Mock matchMedia on window/win for theme.js to load without error in JSDOM
  win.matchMedia = win.matchMedia || function() {
    return {
      matches: false,
      addListener: function() {},
      removeListener: function() {},
      addEventListener: function() {},
      removeEventListener: function() {}
    };
  };

  // Clear cache for JS files to execute freshly in this JSDOM context
  delete require.cache[require.resolve('../../docs/js/config.js')];
  delete require.cache[require.resolve('../../docs/js/catalog.js')];
  delete require.cache[require.resolve('../../docs/js/cart.js')];
  delete require.cache[require.resolve('../../docs/js/ui.js')];
  delete require.cache[require.resolve('../../docs/js/theme.js')];
  delete require.cache[require.resolve('../../docs/js/store.js')];

  // Load the scripts into the global JSDOM context
  require('../../docs/js/config.js');
  require('../../docs/js/catalog.js');
  require('../../docs/js/cart.js');
  global.BMCart = win.BMCart;
  require('../../docs/js/ui.js');
  require('../../docs/js/theme.js');
  require('../../docs/js/store.js');

  const sectionEl = win.document.querySelector(`[data-testid="${cleanId}"]`);
  assert.ok(sectionEl, `Element with data-testid="${cleanId}" must exist in JSDOM context`);

  // Assert that there's a section with the appropriate heading / content if necessary
  const heading = sectionEl.querySelector('h2');
  assert.ok(heading && heading.textContent.includes(sectionName), `Section should have heading/title matching "${sectionName}"`);

  // Save the window and document to the scenario context
  this.window = win;
  this.document = win.document;
});

When('I select {string} and add it to cart with {string}', function (bundleName, testid) {
  const cleanId = parseTestId(testid);
  const win = this.window;
  const doc = this.document;

  const addBtn = doc.querySelector(`[data-testid="${cleanId}"]`);
  assert.ok(addBtn, `Button with data-testid="${cleanId}" must exist`);

  // Simulate standard mouse click event
  const clickEvent = new win.MouseEvent('click', { bubbles: true, cancelable: true });
  addBtn.dispatchEvent(clickEvent);
});

Then('my cart contains {string} with price and constituent breakdown', function (bundleName) {
  const win = this.window;
  const doc = this.document;

  const cartLines = win.BMCart.lines();
  const bundleLine = cartLines.find(l => l.name === bundleName);
  assert.ok(bundleLine, `Cart must contain the bundle "${bundleName}"`);

  // Check price (The Daily Glow Kit is 2800 cents / $28.00)
  assert.strictEqual(bundleLine.price, 2800, "Bundle price must be 2800 cents");

  // Verify constituent breakdown is visible in the cart items list
  const cartItemsEl = doc.getElementById('cart-items');
  assert.ok(cartItemsEl, "Cart items container (#cart-items) must exist");

  const itemText = cartItemsEl.textContent;
  assert.ok(itemText.includes(bundleName), `Cart drawer must show the bundle name "${bundleName}"`);
  assert.ok(itemText.includes('$28'), `Cart drawer must show the bundle price $28`);

  // Verify constituents: Balm, Lip Oil, Hand Salve — Day
  assert.ok(itemText.includes("Balm"), "Cart must display constituent: Balm");
  assert.ok(itemText.includes("Lip Oil"), "Cart must display constituent: Lip Oil");
  assert.ok(itemText.includes("Hand Salve — Day"), "Cart must display constituent: Hand Salve — Day");
  assert.ok(itemText.includes("Includes"), "Cart must display constituent breakdown prefix 'Includes'");
});

After(function () {
  if (this.window) {
    this.window.close();
  }
});
