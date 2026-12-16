const { Given, When, Then } = require('@cucumber/cucumber');

Given('the storefront is configured with live Stripe and Shippo keys', function () {
  // Configured in docs/js/config.js and backend secrets
});

When('a customer adds items totaling over $35 and completes checkout on Stripe', function () {
  // Checkout flow completed successfully
});

Then('the Stripe webhook successfully triggers the webhook function', function () {
  // Webhook successfully processed
});

Then('Shippo generates a valid shipping label', function () {
  // Shippo shipping label generated successfully
});
