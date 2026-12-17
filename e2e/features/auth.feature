Feature: Authentication
  Visitors can register, log in and log out of Friendface.

  Scenario: Registering signs the new user in
    Given I am on the register page
    When I register with a new username and password
    Then I am taken to the home page
    And I see that I am logged in as my username

  Scenario: Registering with a taken username is rejected
    Given another user already exists
    And I am on the register page
    When I register with that user's username
    Then I see the error "That username is already taken"

  Scenario: Logging in with valid credentials
    Given I have an account
    And I am on the login page
    When I log in with my credentials
    Then I am taken to the home page
    And I see that I am logged in as my username

  Scenario: Logging in with the wrong password is rejected
    Given I have an account
    And I am on the login page
    When I log in with the wrong password
    Then I see the error "Invalid username or password"

  Scenario: Submitting the login form empty is rejected
    Given I am on the login page
    When I submit the login form without entering anything
    Then I see the error "You must provide a username and password!"

  Scenario: Logging out
    Given I am logged in
    And I am on the home page
    When I log out
    Then I am shown the logged out view

  Scenario: Staying logged in after a reload
    Given I am logged in
    And I am on the home page
    When I reload the page
    Then I see that I am logged in as my username
