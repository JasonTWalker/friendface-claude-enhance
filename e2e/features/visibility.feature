Feature: Logged out visitors
  Visitors who are not logged in can read posts but not interact with them.

  Scenario: Logged out visitors cannot like or delete
    Given another user has posted "Look but don't touch"
    And I am on the home page
    Then I see the post "Look but don't touch" in the feed
    And I am shown the logged out view
    And no post has like or delete buttons
