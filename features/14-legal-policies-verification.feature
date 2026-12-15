Feature: Legal Policies
  Scenario: Reviewing store terms and privacy
    When a visitor views the terms or privacy page
    Then they see the correct 30-day return window and Washington state governing law specified
