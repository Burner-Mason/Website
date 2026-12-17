Feature: Warm Organic Wellness Redesign
  Scenario: Viewing the homepage with warm organic wellness branding
    Given I visit the Burner-Mason homepage
    Then I should see a warm organic wellness color palette with soft sage green, warm cream, and earthy clay tones
    And I should see engaging product cards featuring high-quality organic product and lifestyle images
    And the responsive navigation and dark/light mode toggle should remain fully functional

  Scenario: Viewing the catalog loading state
    Given I visit the Burner-Mason homepage
    And the product catalog is loading
    Then I should see pulsing skeleton loaders with warm cream placeholder boxes

  Scenario: Viewing the catalog empty state
    Given I visit the Burner-Mason homepage
    And no products are found in the catalog
    Then I should see a centered clean card with a botanical archive icon
    And a "No products found" heading with a category reset prompt
