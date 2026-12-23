@task:lifestyle-gallery-badges @story:lifestyle-imagery @assignee:engineer-1 @after:conversational-copywriting @repo:Website
Feature: Editorial lifestyle image gallery and badges
  Integrate lifestyle photography and small-batch trust badges.

  @testid:lifestyle-gallery @testid:trust-badges
  Scenario: Lifestyle gallery and trust badges are visible
    Given I view the homepage and product detail pages
    When the visual media and trust badge sections load
    Then image elements within "@testid:lifestyle-gallery" contain descriptive alt attributes
    And the trust badges "@testid:trust-badges" display natural ingredients and small-batch icons
