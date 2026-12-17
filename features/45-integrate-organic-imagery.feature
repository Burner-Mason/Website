Feature: Warm Organic Wellness Redesign
  Scenario: Viewing a product detail page with trust badges and rich imagery
    Given I select a product from the catalog
    Then I should see detailed organic product photography and lifestyle visuals
    And prominent trust badges for "100% Natural Ingredients", "Small Batch Handmade in Washington", and "Cruelty-Free & Sustainably Sourced"
    And an easy "Add to Cart" action that updates the drawer/cart counter
