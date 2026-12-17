import type { Locator, Page } from 'playwright'

// Login and Register share one form component (AuthForm), so one page object covers both.
export class AuthPage {
    private readonly page: Page
    constructor(page: Page) {
        this.page = page
    }

    get username(): Locator {
        return this.page.getByLabel('Username')
    }
    get password(): Locator {
        return this.page.getByLabel('Password')
    }
    get error(): Locator {
        return this.page.getByRole('alert')
    }

    async gotoLogin() {
        await this.page.goto('/login')
    }
    async gotoRegister() {
        await this.page.goto('/register')
    }

    async submit(mode: 'Log in' | 'Register', username: string, password: string) {
        await this.username.fill(username)
        await this.password.fill(password)
        // the nav bar also has links with these names; the submit is the only button
        await this.page.getByRole('button', { name: mode, exact: true }).click()
    }
}
