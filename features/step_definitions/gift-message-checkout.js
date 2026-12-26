const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const http = require('http');

// Capture Node's native global fetch at require time
const nativeFetch = global.fetch;

async function initCheckoutPage(context) {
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

  context.requests = [];
  context.checkoutWillFail = false;
  context.mockGiftMessageResponse = "";

  // Start HTTP stand-in server
  context.server = http.createServer((req, res) => {
    let bodyChunks = [];
    req.on('data', chunk => {
      bodyChunks.push(chunk);
    }).on('end', () => {
      const bodyText = Buffer.concat(bodyChunks).toString();
      let bodyJson = null;
      try {
        bodyJson = JSON.parse(bodyText);
      } catch (e) {}

      context.requests.push({
        url: req.url,
        method: req.method,
        body: bodyJson,
        options: {
          method: req.method,
          body: bodyText
        }
      });

      // Headers for CORS/JSON
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      if (req.url.includes('rates')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          rates: [
            { id: "rate_123", label: "Standard Shipping", amount: 500, eta: "3-5 days" }
          ]
        }));
        return;
      }

      if (req.url === '/' || req.url.includes('checkout')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        const respObj = {
          url: "https://checkout.stripe.com/pay/mock_session_abc123",
          amount: 3299
        };
        // include giftMessage in response if present/requested
        if (bodyJson && typeof bodyJson.giftMessage !== 'undefined') {
          respObj.giftMessage = bodyJson.giftMessage;
        }
        res.end(JSON.stringify(respObj));
        return;
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: "Not found" }));
    });
  });

  await new Promise((resolve) => {
    context.server.listen(0, '127.0.0.1', () => {
      context.serverPort = context.server.address().port;
      resolve();
    });
  });

  // Mock window.BM_CONFIG
  win.BM_CONFIG = {
    RATES_URL: `http://127.0.0.1:${context.serverPort}/rates`,
    CHECKOUT_URL: `http://127.0.0.1:${context.serverPort}/`,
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
    RATES_URL: `http://127.0.0.1:${context.serverPort}/rates`,
    CHECKOUT_URL: `http://127.0.0.1:${context.serverPort}/`,
    STRIPE_PUBLISHABLE_KEY: "pk_test_mock",
  };

  require('../../docs/js/catalog.js');
  require('../../docs/js/cart.js');
  
  global.BMCart = win.BMCart;
  require('../../docs/js/theme.js');

  // Ensure Node global fetch and JSDOM window fetch point to nativeFetch
  global.fetch = nativeFetch;
  win.fetch = nativeFetch;

  // Mock Stripe on window
  win._stripeOnHandlers = {};
  win._stripeElementsMock = {
    submit: async () => ({ error: null })
  };
  win.Stripe = function() {
    return {
      elements: function(opts) {
        return win._stripeElementsMock;
      }
    };
  };
  win._stripeElementsMock.create = function(type, opts) {
    return {
      mount: function(selector) {},
      on: function(event, handler) {
        win._stripeOnHandlers[event] = handler;
      }
    };
  };
  global.Stripe = win.Stripe;

  require('../../docs/js/checkout.js');

  context.window = winProxy;
  context.jsdomWindow = win;
  context.document = win.document;
}

Given('I am on the checkout page with items in my cart', async function () {
  await initCheckoutPage(this);
});

When('I check {string}, enter a valid gift message, and submit checkout', async function (checkboxLabel) {
  const win = this.window;
  const doc = this.document;

  const giftCheckbox = doc.getElementById("gift-checkbox");
  assert.ok(giftCheckbox, "Expected gift-checkbox to exist");
  giftCheckbox.checked = true;
  giftCheckbox.dispatchEvent(new win.Event('change', { bubbles: true }));

  const giftInput = doc.getElementById("gift-message-input");
  assert.ok(giftInput, "Expected gift-message-input to exist");
  giftInput.value = "Hope you love this gift! Happy holidays.";
  giftInput.dispatchEvent(new win.Event('input', { bubbles: true }));

  // Fill in required address fields to submit form successfully
  const form = doc.querySelector(`[data-testid="checkout-form"]`);
  assert.ok(form, `Form with data-testid="checkout-form" must exist`);
  form.querySelector('#name').value = "Alex Smith";
  form.querySelector('#email').value = "alex@example.com";
  form.querySelector('#line1').value = "123 Main St";
  form.querySelector('#city').value = "San Francisco";
  form.querySelector('#state').value = "CA";
  form.querySelector('#zip').value = "94105";

  const submitBtn = doc.querySelector(`[data-testid="checkout-submit"]`);
  assert.ok(submitBtn, "Expected checkout-submit button to exist");

  const clickEvent = new win.MouseEvent('click', { bubbles: true, cancelable: true });
  submitBtn.dispatchEvent(clickEvent);

  const submitEvent = new win.Event('submit', { bubbles: true, cancelable: true });
  form.dispatchEvent(submitEvent);

  // Wait for the async chain to complete
  for (let i = 0; i < 20; i++) {
    const hasCheckoutReq = this.requests.some(r => (r.url.includes('checkout') || r.url === '/') && r.options && r.options.method === "POST");
    const hasRedirect = win.location.href.startsWith("https://checkout.stripe.com/");
    if (hasCheckoutReq && hasRedirect) {
      await new Promise(resolve => setTimeout(resolve, 10));
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
});

Then('the accepted gift message is displayed next to the order total before redirecting to Stripe', function () {
  const doc = this.document;
  const displayEl = doc.getElementById("gift-message-display");
  assert.ok(displayEl, "Expected gift-message-display element to exist");
  assert.strictEqual(displayEl.textContent, "Hope you love this gift! Happy holidays.");

  // verify the checkout request payload actually contained the giftMessage
  const checkoutReq = this.requests.find(r => (r.url.includes('checkout') || r.url === '/') && r.options && r.options.method === "POST");
  assert.ok(checkoutReq, "Expected checkout request to be sent");
  const body = JSON.parse(checkoutReq.options.body);
  assert.strictEqual(body.giftMessage, "Hope you love this gift! Happy holidays.");
});

When('I leave the gift option unchecked and submit checkout', async function () {
  const win = this.window;
  const doc = this.document;

  const giftCheckbox = doc.getElementById("gift-checkbox");
  assert.ok(giftCheckbox, "Expected gift-checkbox to exist");
  giftCheckbox.checked = false;
  giftCheckbox.dispatchEvent(new win.Event('change', { bubbles: true }));

  // Fill in required address fields to submit form successfully
  const form = doc.querySelector(`[data-testid="checkout-form"]`);
  assert.ok(form, `Form with data-testid="checkout-form" must exist`);
  form.querySelector('#name').value = "Alex Smith";
  form.querySelector('#email').value = "alex@example.com";
  form.querySelector('#line1').value = "123 Main St";
  form.querySelector('#city').value = "San Francisco";
  form.querySelector('#state').value = "CA";
  form.querySelector('#zip').value = "94105";

  const submitBtn = doc.querySelector(`[data-testid="checkout-submit"]`);
  assert.ok(submitBtn, "Expected checkout-submit button to exist");

  const clickEvent = new win.MouseEvent('click', { bubbles: true, cancelable: true });
  submitBtn.dispatchEvent(clickEvent);

  const submitEvent = new win.Event('submit', { bubbles: true, cancelable: true });
  form.dispatchEvent(submitEvent);

  // Wait for the async chain to complete
  for (let i = 0; i < 20; i++) {
    const hasCheckoutReq = this.requests.some(r => (r.url.includes('checkout') || r.url === '/') && r.options && r.options.method === "POST");
    const hasRedirect = win.location.href.startsWith("https://checkout.stripe.com/");
    if (hasCheckoutReq && hasRedirect) {
      await new Promise(resolve => setTimeout(resolve, 10));
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
});

Then('the order proceeds without a gift message', function () {
  const doc = this.document;
  const displayEl = doc.getElementById("gift-message-display");
  if (displayEl) {
    assert.ok(displayEl.textContent === "" || displayEl.textContent === undefined, "Expected display message to be empty");
  }

  // verify the checkout request payload actually contained an empty giftMessage
  const checkoutReq = this.requests.find(r => (r.url.includes('checkout') || r.url === '/') && r.options && r.options.method === "POST");
  assert.ok(checkoutReq, "Expected checkout request to be sent");
  const body = JSON.parse(checkoutReq.options.body);
  assert.strictEqual(body.giftMessage, "");
});

After(function () {
  global.fetch = nativeFetch;
  if (this.server) {
    this.server.close();
  }
  if (this.jsdomWindow) {
    this.jsdomWindow.close();
  }
});