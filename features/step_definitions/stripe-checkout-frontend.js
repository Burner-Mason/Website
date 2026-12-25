const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

// Helper to clean testid strings (e.g. "@testid:glow-bundles-section" -> "glow-bundles-section")
function parseTestId(id) {
  return id.replace(/^@testid:/, '').replace(/^"|\\\"$/g, '');
}

function initCheckoutPage(context) {
  const checkoutPath = path.join(__dirname, '../../docs/checkout.html');
  const checkoutHtml = fs.readFileSync(checkoutPath, 'utf8');

  const domOpts = {
    url: "http://localhost/checkout.html",
    runScripts: "dangerously"
  };
  const jsdom = new JSDOM(checkoutHtml, domOpts);
  const win = jsdom.window;

  // Mock window.location to prevent JSDOM navigation errors
  const mockLocation = {
    href: "http://localhost/checkout.html",
    origin: "http://localhost",
    assign(url) { this.href = url; },
    replace(url) { this.href = url; },
    toString() { return this.href; }
  };

  const winProxy = new Proxy(win, {
    get(target, prop) {
      if (prop === 'location') {
        return mockLocation;
      }
      if (prop === 'window' || prop === 'self' || prop === 'globalThis') {
        return winProxy;
      }
      const val = Reflect.get(target, prop);
      if (typeof val === 'function' && !/^[A-Z]/.test(prop)) {
        return val.bind(target);
      }
      return val;
    }
  });

  // Set up globals
  global.window = winProxy;
  global.document = win.document;
  global.location = mockLocation;
  global.localStorage = win.localStorage;
  global.bmMoney = (cents) => "$" + (cents / 100).toFixed(2).replace(/\.00$/, "");

  // Override Node globals with JSDOM counterparts
  global.Event = win.Event;
  global.CustomEvent = win.CustomEvent;
  global.MouseEvent = win.MouseEvent;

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

  // Pre-populate cart in localStorage
  win.localStorage.setItem('bm_cart_v1', JSON.stringify({ "balm-original": 2 }));

  // Mock window.BM_CONFIG
  win.BM_CONFIG = {
    RATES_URL: "https://mock-rates.local/rates",
    CHECKOUT_URL: "https://mock-checkout.local/checkout",
    STRIPE_PUBLISHABLE_KEY: "pk_test_mock",
  };

  // Clear cache and load catalog, cart, checkout scripts
  delete require.cache[require.resolve('../../docs/js/config.js')];
  delete require.cache[require.resolve('../../docs/js/catalog.js')];
  delete require.cache[require.resolve('../../docs/js/cart.js')];
  delete require.cache[require.resolve('../../docs/js/theme.js')];
  delete require.cache[require.resolve('../../docs/js/checkout.js')];

  require('../../docs/js/config.js');

  // Re-apply mocked configuration after requiring config.js
  win.BM_CONFIG = {
    RATES_URL: "https://mock-rates.local/rates",
    CHECKOUT_URL: "https://mock-checkout.local/checkout",
    STRIPE_PUBLISHABLE_KEY: "pk_test_mock",
  };

  require('../../docs/js/catalog.js');
  require('../../docs/js/cart.js');
  
  global.BMCart = win.BMCart;
  require('../../docs/js/theme.js');

  // Let's set up a spy/mock for fetch and location redirection!
  context.requests = [];
  win.fetch = async (url, options) => {
    context.requests.push({ url, options });
    if (url.includes('rates')) {
      return {
        ok: true,
        json: async () => ({
          rates: [
            { id: "rate_123", label: "Standard Shipping", amount: 500, eta: "3-5 days" }
          ]
        })
      };
    }
    if (url.includes('checkout')) {
      if (context.checkoutWillFail) {
        return {
          ok: false,
          status: 500,
          json: async () => ({ error: "Stripe service failed" })
        };
      }
      return {
        ok: true,
        json: async () => ({
          url: "https://checkout.stripe.com/pay/mock_session_abc123"
        })
      };
    }
    return { ok: false, json: async () => ({ error: "Not found" }) };
  };

  // Map win.fetch to global.fetch in Node so checkout.js script can call it
  context.originalFetch = global.fetch;
  global.fetch = win.fetch;

  // Mock Stripe on window
  win.Stripe = function() {
    return {
      elements: () => ({
        create: () => ({
          mount: () => {},
          on: () => {},
        })
      })
    };
  };
  global.Stripe = win.Stripe;

  require('../../docs/js/checkout.js');

  context.window = winProxy;
  context.jsdomWindow = win;
  context.document = win.document;
}

async function submitForm(context) {
  const win = context.window;
  const doc = context.document;

  const form = doc.querySelector(`[data-testid="checkout-form"]`);
  assert.ok(form, `Form with data-testid="checkout-form" must exist`);

  const submitBtn = doc.querySelector(`[data-testid="checkout-submit"]`);
  assert.ok(submitBtn, `Submit button with data-testid="checkout-submit" must exist`);

  // Fill in required address fields
  form.querySelector('#name').value = "Alex Smith";
  form.querySelector('#email').value = "alex@example.com";
  form.querySelector('#line1').value = "123 Main St";
  form.querySelector('#city').value = "San Francisco";
  form.querySelector('#state').value = "CA";
  form.querySelector('#zip').value = "94105";

  // Simulate standard mouse click event
  const clickEvent = new win.MouseEvent('click', { bubbles: true, cancelable: true });
  submitBtn.dispatchEvent(clickEvent);

  // Also dispatch submit event directly to form in JSDOM environments to be absolutely robust
  const submitEvent = new win.Event('submit', { bubbles: true, cancelable: true });
  form.dispatchEvent(submitEvent);

  // Wait for the async chain (fetch rates -> post checkout -> redirect) to complete
  for (let i = 0; i < 20; i++) {
    const hasCheckoutReq = context.requests.some(r => r.url.includes('checkout') && r.options && r.options.method === "POST");
    const hasRedirect = win.location.href.startsWith("https://checkout.stripe.com/");
    if (hasCheckoutReq && (hasRedirect || context.checkoutWillFail)) {
      // Small timeout to allow event queue to process error rendering
      await new Promise(resolve => setTimeout(resolve, 10));
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
}

Given('I have items in my shopping cart and I am on the checkout page', function () {
  initCheckoutPage(this);
});

When('I enter shipping details in {string} and click checkout submit button {string}', async function (formTestId, submitTestId) {
  const win = this.window;
  const doc = this.document;

  const cleanFormId = parseTestId(formTestId);
  const cleanSubmitId = parseTestId(submitTestId);

  const form = doc.querySelector(`[data-testid="${cleanFormId}"]`);
  assert.ok(form, `Form with data-testid="${cleanFormId}" must exist`);

  const submitBtn = doc.querySelector(`[data-testid="${cleanSubmitId}"]`);
  assert.ok(submitBtn, `Submit button with data-testid="${cleanSubmitId}" must exist`);

  // Fill in required address fields
  form.querySelector('#name').value = "Alex Smith";
  form.querySelector('#email').value = "alex@example.com";
  form.querySelector('#line1').value = "123 Main St";
  form.querySelector('#city').value = "San Francisco";
  form.querySelector('#state').value = "CA";
  form.querySelector('#zip').value = "94105";

  // Simulate standard mouse click event
  const clickEvent = new win.MouseEvent('click', { bubbles: true, cancelable: true });
  submitBtn.dispatchEvent(clickEvent);

  // Also dispatch submit event directly to form in JSDOM environments to be absolutely robust
  const submitEvent = new win.Event('submit', { bubbles: true, cancelable: true });
  form.dispatchEvent(submitEvent);

  // Wait for the async chain (fetch rates -> post checkout -> redirect) to complete
  for (let i = 0; i < 20; i++) {
    const hasCheckoutReq = this.requests.some(r => r.url.includes('checkout') && r.options && r.options.method === "POST");
    const hasRedirect = win.location.href.startsWith("https://checkout.stripe.com/");
    if (hasCheckoutReq && (hasRedirect || this.checkoutWillFail)) {
      // Small timeout to allow event queue to process error rendering
      await new Promise(resolve => setTimeout(resolve, 10));
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
});

Then('the browser calls the Stripe checkout backend function', function () {
  const checkoutReq = this.requests.find(r => r.url.includes('checkout') && r.options && r.options.method === "POST");
  const ratesMsg = this.document.getElementById('rates-msg') ? this.document.getElementById('rates-msg').textContent : 'no rates-msg element';
  const requestsMade = this.requests.map(r => ({ url: r.url, body: r.options ? r.options.body : null }));
  assert.ok(checkoutReq, `Browser must make a request to the Stripe checkout backend function. Made requests: ${JSON.stringify(requestsMade)}. rates-msg content: \"${ratesMsg}\".`);
  assert.strictEqual(checkoutReq.options.method, "POST", "Checkout request must be a POST request");

  const body = JSON.parse(checkoutReq.options.body);
  assert.ok(body.items && body.items.length > 0, "Payload must contain cart items");
  assert.ok(body.address, "Payload must contain shipping address");
  assert.ok(body.shippingRateId, "Payload must contain shippingRateId");
});

Then('redirects me to the Stripe secure payment page', function () {
  const win = this.window;
  assert.ok(win.location.href.startsWith("https://checkout.stripe.com/"), `Expected redirection to Stripe, but got: ${win.location.href}`);
});

Given('the Stripe checkout backend function will fail', function () {
  this.checkoutWillFail = true;
});

Then('I remain on the checkout page', function () {
  assert.strictEqual(this.window.location.href, "http://localhost/checkout.html");
});

Then('the error message element {string} displays {string}', function (errorTestId, expectedMessage) {
  const cleanId = parseTestId(errorTestId);
  const element = this.document.querySelector(`[data-testid="${cleanId}"]`);
  assert.ok(element, `Expected to find element with data-testid="${cleanId}"`);
  assert.strictEqual(element.textContent.trim(), expectedMessage);
});

// Story (PRD) Scenario Step Definitions
Given('I have items in my cart and valid shipping address and method selected', function () {
  initCheckoutPage(this);
});

When('I submit the checkout form or proceed to payment', async function () {
  await submitForm(this);
});

Then("the browser redirects to Stripe's hosted payment page URL provided by the checkout service", function () {
  assert.ok(this.window.location.href.startsWith("https://checkout.stripe.com/"), `Expected redirection to Stripe, but got: ${this.window.location.href}`);
});

Given('I am on the checkout page', function () {
  initCheckoutPage(this);
});

When('the checkout service returns an error response', async function () {
  this.checkoutWillFail = true;
  await submitForm(this);
});

Then('I remain on the checkout page and a descriptive error message is displayed', function () {
  assert.strictEqual(this.window.location.href, "http://localhost/checkout.html");
  const element = this.document.querySelector('[data-testid="checkout-error"]');
  assert.ok(element, 'Expected to find element with data-testid="checkout-error"');
  assert.strictEqual(element.textContent.trim(), "The payment page could not be opened. Please try again.");
});

After(function () {
  if (this.originalFetch) {
    global.fetch = this.originalFetch;
  } else {
    delete global.fetch;
  }
  if (this.jsdomWindow) {
    this.jsdomWindow.close();
  }
});
