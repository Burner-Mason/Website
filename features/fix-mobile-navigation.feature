@task:fix-mobile-navigation @story:pop-aesthetic-theme @repo:Website
Feature: Fix mobile navigation menu
  As a mobile shopper browsing the storefront
  I want the top navigation menu to fit completely on my phone's screen
  So that I can access "About", the theme button, and the Cart without horizontal scrolling or layout cutoff.

  @testid:navigation @testid:theme-toggle
  Scenario Outline: Navigation menu fits on a phone screen of 390px width for all pages
    Given I open the Burner Mason "<page>" page on a mobile device of 390px width
    When I view the top navigation menu
    Then all elements including "About", the theme button, and the Cart are fully visible
    And all navigation menu elements are clickable
    And the page does not scroll horizontally.

    Examples:
      | page    |
      | index   |
      | about   |
      | product |
