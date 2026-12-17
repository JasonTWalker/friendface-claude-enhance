import { setWorldConstructor, World, type IWorldOptions } from '@cucumber/cucumber'
import type { Browser, BrowserContext, Page } from 'playwright'
import { createPost, registerUser, uniqueName, type Session } from './api.ts'
import { UI_URL } from './servers.ts'
import { HomePage } from '../pages/HomePage.ts'
import { AuthPage } from '../pages/AuthPage.ts'

export class FriendfaceWorld extends World {
    context!: BrowserContext
    page!: Page
    home!: HomePage
    auth!: AuthPage

    // the user this scenario acts as, plus any other users it has created
    session?: Session
    password = ''
    postContent = ''

    constructor(options: IWorldOptions) {
        super(options)
    }

    async open(browser: Browser) {
        this.context = await browser.newContext({ baseURL: UI_URL })
        this.page = await this.context.newPage()
        this.page.setDefaultTimeout(10_000)
        this.home = new HomePage(this.page)
        this.auth = new AuthPage(this.page)
    }

    async close() {
        await this.context?.close()
    }

    newUsername(prefix = 'user') {
        return uniqueName(prefix)
    }

    async registerViaApi(prefix = 'user') {
        const username = this.newUsername(prefix)
        return registerUser(username)
    }

    // fast login: put credentials where the app's authSlice hydrates from
    async signInAs(session: Session) {
        this.session = session
        await this.context.addInitScript(
            (value) => localStorage.setItem('friendface-auth', value),
            JSON.stringify(session),
        )
    }

    async seedPostBy(author: Session, content: string) {
        await createPost(author, content)
    }
}

setWorldConstructor(FriendfaceWorld)
