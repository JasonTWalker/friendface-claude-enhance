import { After, AfterAll, BeforeAll, Before, Status, setDefaultTimeout } from '@cucumber/cucumber'
import { chromium, type Browser } from 'playwright'
import { startServers, stopServers } from './servers.ts'
import type { FriendfaceWorld } from './world.ts'

setDefaultTimeout(30_000)

let browser: Browser

BeforeAll({ timeout: 120_000 }, async () => {
    await startServers()
    // HEADED=true shows the browser; SLOWMO=<ms> delays every Playwright action (see `npm run e2e:headed`)
    browser = await chromium.launch({
        headless: process.env.HEADED !== 'true',
        slowMo: Number(process.env.SLOWMO ?? 0),
    })
})

AfterAll(async () => {
    await browser?.close()
    stopServers()
})

Before(async function (this: FriendfaceWorld) {
    await this.open(browser)
})

After(async function (this: FriendfaceWorld, scenario) {
    if (scenario.result?.status === Status.FAILED) {
        this.attach(await this.page.screenshot({ fullPage: true }), 'image/png')
    }
    await this.close()
})
