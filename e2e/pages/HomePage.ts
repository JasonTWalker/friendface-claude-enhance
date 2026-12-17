import type { Locator, Page } from 'playwright'

export class HomePage {
    private readonly page: Page
    constructor(page: Page) {
        this.page = page
    }

    async goto() {
        await this.page.goto('/')
    }

    post(content: string): Locator {
        return this.page.locator('article.post').filter({ hasText: content })
    }
    likeButton(content: string): Locator {
        return this.post(content).getByTestId('like-button')
    }
    deleteButton(content: string): Locator {
        return this.post(content).getByTestId('delete-button')
    }
    likes(content: string): Locator {
        return this.post(content).locator('.post__likes')
    }

    get loggedInAs(): Locator {
        return this.page.locator('.nav__user')
    }
    get logOutButton(): Locator {
        return this.page.getByRole('button', { name: 'Log out' })
    }
    get logInLink(): Locator {
        return this.page.getByRole('link', { name: 'Log in' })
    }
    get loggedOutNotice(): Locator {
        return this.page.getByText('Log in to create posts and like them.')
    }
    get anyLikeButton(): Locator {
        return this.page.getByTestId('like-button')
    }
    get anyDeleteButton(): Locator {
        return this.page.getByTestId('delete-button')
    }

    async createPost(content: string) {
        // the app's button label is misspelled "Create Postt"; matching loosely keeps a typo fix from breaking tests
        await this.page.getByRole('button', { name: /^Create Post+$/ }).click()
        // the form's label isn't associated with the input, so select by name attribute
        await this.page.locator('input[name=content]').fill(content)
        await this.page.getByRole('button', { name: 'Create Post', exact: true }).click()
    }
    async like(content: string) {
        await this.likeButton(content).click()
    }
    async delete(content: string) {
        await this.deleteButton(content).click()
    }
}
