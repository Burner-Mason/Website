const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

Given('I entered my destination address in the checkout form', function () {
  const checkoutPath = path.join(__dirname, '../../docs/checkout.html');
  assert.ok(fs.existsSync(checkoutPath), 'checkout.html must exist');
  
  const html = fs.readFileSync(checkoutPath, 'utf8');

  // Clear require cache for our JSDOM executed files
  delete require.cache[require.resolve('../../docs/js/config.js')];
  delete require.cache[require.resolve('../../docs/js/catalog.js')];
  delete require.cache[require.resolve('../../docs/js/cart.js')];
  delete require.cache[require.resolve('../../docs/js/theme.js')];
  delete require.cache[require.resolve('../../docs/js/checkout.js')];

  const dom = new JSDOM(html, {
    url: "http://localhost/checkout.html",
    runScripts: "dangerously"
  });

  this.window = dom.window;
  this.document = dom.window.document;

  // Mock window.matchMedia on JSDOM window
  dom.window.matchMedia = dom.window.matchMedia || function() {
    return {
      matches: false,
      addListener: function() {},
      removeListener: function() {},
      addEventListener: function() {},
      removeEventListener: function() {}
    };
  };

  global.window = dom.window;
  global.document = dom.window.document;
  global.location = dom.window.location;
  global.localStorage = dom.window.localStorage;
  global.navigator = dom.window.navigator;
  global.matchMedia = dom.window.matchMedia;

  // Mock bmMoney globally in node context if needed
  global.bmMoney = (cents) => "$" + (cents / 100).toFixed(2).replace(/\.00$/, "");

  // Mock Stripe on the window object
  dom.window.Stripe = () => ({
    elements: () => ({
      create: () => ({
        mount: () => {},
        on: () => {},
      }),
    }),
  });

  // Setup cart with a valid buyable item
  dom.window.localStorage.setItem('bm_cart_v1', JSON.stringify({
    'balm-original': 1
  }));

  // Mock fetch on window to return fake shipping rates
  this.fetchCalled = false;
  this.fetchPayload = null;
  
  dom.window.fetch = async (url, options) => {
    if (url.includes('rates') || url === dom.window.BM_CONFIG.RATES_URL) {
      this.fetchCalled = true;
      this.fetchPayload = JSON.parse(options.body);
      return {
        ok: true,
        json: async () => ({
          rates: [
            { id: "rate_mock_1", label: "USPS First-Class Package", amount: 599, eta: "~3 days" },
            { id: "rate_mock_2", label: "USPS Priority Mail", amount: 899, eta: "~2 days" }
          ]
          // The real backend (bm-fn-rates) returns rate amounts in cents, and checkout.js uses bmMoney(rate.amount), which formats in cents.
        })
      };
    }
    return { ok: true, json: async () => ({}) };
  };

  // Map Node's global fetch to JSDOM's window fetch to block live backend warming requests
  global.fetch = dom.window.fetch;

  // Re-load and run the client-side files in the JSDOM window context
  require('../../docs/js/config.js');
  require('../../docs/js/catalog.js');
  require('../../docs/js/cart.js');

  // Expose BMCart, bmMoney, and Stripe globally in Node context for checkout.js
  global.BMCart = dom.window.BMCart;
  global.bmMoney = dom.window.bmMoney || global.bmMoney;
  global.Stripe = dom.window.Stripe;

  require('../../docs/js/theme.js');
  require('../../docs/js/checkout.js');

  // Populate form fields
  this.document.getElementById('name').value = 'Shawn Ippolite';
  this.document.getElementById('email').value = 'shawn@example.com';
  this.document.getElementById('line1').value = '215 Clayton St.';
  this.document.getElementById('city').value = 'San Francisco';
  this.document.getElementById('state').value = 'CA';
  this.document.getElementById('zip').value = '94117';
  this.document.getElementById('country').value = 'US';
});

When('the shipping rates request is sent to the rates function', async function () {
  const form = this.document.getElementById('address-form');
  assert.ok(form, 'address-form must exist');

  // Dispatch submit event to trigger rates lookup
  const submitEvent = new this.window.Event('submit', { bubbles: true, cancelable: true });
  form.dispatchEvent(submitEvent);

  // Allow async tasks/microtasks (like fetch and state updates) to finish
  await new Promise(resolve => setTimeout(resolve, 50));
});

Then('the carrier options are displayed in {string}', function (testid) {
  const actualTestId = testid.replace(/^@testid:/, '');
  const container = this.document.querySelector(`[data-testid="${actualTestId}"]`);
  assert.ok(container, `Element with data-testid="${actualTestId}" must exist`);
  
  // Assert carrier options are rendered within the container
  const textContent = container.textContent;
  assert.ok(textContent.includes('USPS First-Class Package'), 'Should render USPS First-Class Package');
  assert.ok(textContent.includes('USPS Priority Mail'), 'Should render USPS Priority Mail');
});

Then('rate selection can be made through {string}', function (testid) {
  const actualTestId = testid.replace(/^@testid:/, '');
  const selectors = Array.from(this.document.querySelectorAll(`[data-testid="${actualTestId}"]`));
  assert.ok(selectors.length > 0, `At least one element with data-testid="${actualTestId}" must exist`);

  const firstSelector = selectors.find(el => el.tagName === 'INPUT');
  assert.ok(firstSelector, 'Should find a radio input selector');

  // Select the rate and dispatch change event
  firstSelector.checked = true;
  const changeEvent = new this.window.Event('change', { bubbles: true });
  firstSelector.dispatchEvent(changeEvent);

  // Verify that summary totals render the shipping rate
  const totals = this.document.getElementById('summary-totals');
  assert.ok(totals, 'summary-totals element must exist');
  assert.ok(totals.innerHTML.includes('$5.99') || totals.innerHTML.includes('5.99'), 'Totals should display selected shipping rate amount');
});
