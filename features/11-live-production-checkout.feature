Feature: Live Production Checkout
  Scenario: Successful live checkout and webhook fulfillment
    Given the storefront is configured with live Stripe and Shippo keys
    When a customer adds items totaling over $35 and completes checkout on Stripe
    Then the Stripe webhook successfully triggers the webhook function
    And Shippo generates a valid shipping label
