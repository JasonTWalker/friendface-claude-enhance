import { Given, When, Then } from '@cucumber/cucumber'
import { expect } from '@playwright/test'
import type { FriendfaceWorld } from '../support/world.ts'

// Post text is made unique per scenario so assertions never collide with seed data or other scenarios.
const uniq = (world: FriendfaceWorld, text: string) => `${text} [${world.newUsername('p')}]`
const names = new WeakMap<FriendfaceWorld, Map<string, string>>()
function unique(world: FriendfaceWorld, text: string) {
    let map = names.get(world)
    if (!map) names.set(world, (map = new Map()))
    if (!map.has(text)) map.set(text, uniq(world, text))
    return map.get(text)!
}

Given('another user has posted {string}', async function (this: FriendfaceWorld, text: string) {
    await this.seedPostBy(await this.registerViaApi('other'), unique(this, text))
})

Given('I have posted {string}', async function (this: FriendfaceWorld, text: string) {
    await this.seedPostBy(this.session!, unique(this, text))
})

When('I create a post saying {string}', async function (this: FriendfaceWorld, text: string) {
    await this.home.createPost(unique(this, text))
})

When('I like the post {string}', async function (this: FriendfaceWorld, text: string) {
    const before = await this.home.likes(unique(this, text)).innerText()
    await this.home.like(unique(this, text))
    // wait for the server round-trip so consecutive likes don't race
    await expect(this.home.likes(unique(this, text))).not.toHaveText(before)
})

When('I delete the post {string}', async function (this: FriendfaceWorld, text: string) {
    await this.home.delete(unique(this, text))
})

Then(/^I see (?:my|the) post "([^"]*)" in the feed$/, async function (this: FriendfaceWorld, text: string) {
    await expect(this.home.post(unique(this, text))).toBeVisible()
})

Then('the post {string} is no longer in the feed', async function (this: FriendfaceWorld, text: string) {
    await expect(this.home.post(unique(this, text))).toHaveCount(0)
})

Then(/^(?:my|the) post "([^"]*)" shows (\d+) likes?$/, async function (this: FriendfaceWorld, text: string, count: string) {
    await expect(this.home.likes(unique(this, text))).toHaveText(new RegExp(`^${count} likes?$`))
})

Then('the post {string} has no delete button', async function (this: FriendfaceWorld, text: string) {
    await expect(this.home.post(unique(this, text))).toBeVisible()
    await expect(this.home.deleteButton(unique(this, text))).toHaveCount(0)
})

Then('no post has like or delete buttons', async function (this: FriendfaceWorld) {
    await expect(this.home.anyLikeButton).toHaveCount(0)
    await expect(this.home.anyDeleteButton).toHaveCount(0)
})
