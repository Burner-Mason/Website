Feature: Aesthetic Product Imagery
  Scenario: Customer inspects product images across the catalog and product pages
    Given the product catalog data in docs/js/catalog.js and image assets are updated
    When the customer browses the catalog grid or views any of the 7 skincare items (Winter Balm, Summer Balm, Balm, Lip Oil, Hand Sanitizer, Day Hand Salve, Night Hand Salve)
    Then high-end professional product and lifestyle photography is seamlessly displayed for all 7 items
