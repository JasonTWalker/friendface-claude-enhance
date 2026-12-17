import { Given, When, Then } from '@cucumber/cucumber'
import { expect } from '@playwright/test'
import { PASSWORD, registerUser, type Session } from '../support/api.ts'
import type { FriendfaceWorld } from '../support/world.ts'

// an account created through the API, to log in to through the UI
const accounts = new WeakMap<FriendfaceWorld, Session>()
const others = new WeakMap<FriendfaceWorld, Session>()

Given('I have an account', async function (this: FriendfaceWorld) {
    accounts.set(this, await this.registerViaApi('me'))
})

Given('another user already exists', async function (this: FriendfaceWorld) {
    others.set(this, await this.registerViaApi('taken'))
})

Given('I am logged in', async function (this: FriendfaceWorld) {
    await this.signInAs(await this.registerViaApi('me'))
})

Given('I am on the register page', async function (this: FriendfaceWorld) {
    await this.auth.gotoRegister()
})

Given('I am on the login page', async function (this: FriendfaceWorld) {
    await this.auth.gotoLogin()
})

Given('I am on the home page', async function (this: FriendfaceWorld) {
    await this.home.goto()
})

When('I register with a new username and password', async function (this: FriendfaceWorld) {
    const username = this.newUsername('new')
    this.session = { user: { id: '', username }, token: '' }
    await this.auth.submit('Register', username, PASSWORD)
})

When("I register with that user's username", async function (this: FriendfaceWorld) {
    await this.auth.submit('Register', others.get(this)!.user.username, PASSWORD)
})

When('I log in with my credentials', async function (this: FriendfaceWorld) {
    const account = accounts.get(this)!
    this.session = account
    await this.auth.submit('Log in', account.user.username, PASSWORD)
})

When('I log in with the wrong password', async function (this: FriendfaceWorld) {
    await this.auth.submit('Log in', accounts.get(this)!.user.username, 'not-the-password')
})

When('I submit the login form without entering anything', async function (this: FriendfaceWorld) {
    await this.page.getByRole('button', { name: 'Log in', exact: true }).click()
})

When('I log out', async function (this: FriendfaceWorld) {
    await this.home.logOutButton.click()
})

When('I reload the page', async function (this: FriendfaceWorld) {
    await this.page.reload()
})

Then('I am taken to the home page', async function (this: FriendfaceWorld) {
    await expect(this.page).toHaveURL(/\/$/)
})

Then('I see that I am logged in as my username', async function (this: FriendfaceWorld) {
    await expect(this.home.loggedInAs).toContainText(this.session!.user.username)
})

Then('I see the error {string}', async function (this: FriendfaceWorld, message: string) {
    await expect(this.auth.error).toHaveText(message)
})

Then('I am shown the logged out view', async function (this: FriendfaceWorld) {
    await expect(this.home.logInLink).toBeVisible()
    await expect(this.home.loggedOutNotice).toBeVisible()
    await expect(this.home.logOutButton).toHaveCount(0)
})
