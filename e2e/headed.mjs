// Runs the e2e suite with a visible browser, slowed down so you can follow along.
// A node wrapper rather than inline env vars, so it works in PowerShell, cmd and bash alike.
// Usage: npm run e2e:headed [-- <cucumber-js args>]   e.g. -- --name "Liking a post"
// Speed: SLOWMO=<ms> (default 500)
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

process.env.HEADED = 'true'
process.env.SLOWMO ??= '500'

// import by path: the package's "exports" map doesn't expose bin/cucumber.js
await import(pathToFileURL(resolve('node_modules/@cucumber/cucumber/bin/cucumber.js')).href)
