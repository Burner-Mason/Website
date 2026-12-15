Feature: Customer Account and Order History
  Scenario: Viewing session order history
    Given a customer has completed an order on the storefront
    When they navigate to the account or order history page
    Then they see their recent order details, items purchased, and shipment status
