Feature: Deleting posts
  Users can only delete their own posts.

  Scenario: Deleting my own post
    Given I am logged in
    And I have posted "Delete me"
    And I am on the home page
    When I delete the post "Delete me"
    Then the post "Delete me" is no longer in the feed

  Scenario: Another user's post cannot be deleted
    Given I am logged in
    And another user has posted "Not yours to delete"
    And I am on the home page
    Then the post "Not yours to delete" has no delete button
