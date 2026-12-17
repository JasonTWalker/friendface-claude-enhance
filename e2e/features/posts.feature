Feature: Creating posts
  Logged in users can publish posts to the feed.

  Scenario: Creating a post
    Given I am logged in
    And I am on the home page
    When I create a post saying "Hello from the e2e suite"
    Then I see my post "Hello from the e2e suite" in the feed
    And my post "Hello from the e2e suite" shows 0 likes

  Scenario: Creating a post when logged out is not possible
    Given I am on the home page
    Then I am shown the logged out view
