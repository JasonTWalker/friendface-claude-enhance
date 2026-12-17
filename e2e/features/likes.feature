Feature: Liking posts
  Logged in users can like posts.

  Scenario: Liking a post
    Given I am logged in
    And another user has posted "Like me please"
    And I am on the home page
    When I like the post "Like me please"
    Then the post "Like me please" shows 1 like

  Scenario: Liking a post twice
    Given I am logged in
    And another user has posted "Double like me"
    And I am on the home page
    When I like the post "Double like me"
    And I like the post "Double like me"
    Then the post "Double like me" shows 2 likes
