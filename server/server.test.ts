// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

// API tests: start the REAL server.mjs (own port, throwaway database) and talk to it over HTTP.
// This checks the auth rules end to end without a browser, which makes it far faster and more precise than e2e.
const PORT = 3456
const BASE = `http://localhost:${PORT}`
const serverFile = resolve(import.meta.dirname, 'server.mjs')
let child: ChildProcess
let dir: string

async function waitUntilUp() {
    const deadline = Date.now() + 20_000
    while (Date.now() < deadline) {
        try { if ((await fetch(`${BASE}/posts`)).ok) return } catch { /* not up yet */ }
        await new Promise(r => setTimeout(r, 200))
    }
    throw new Error('server did not start')
}

const call = (method: string, path: string, body?: unknown, token?: string, rawBody?: string) =>
    fetch(BASE + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
    })

async function register(username: string, password = 'pw') {
    const res = await call('POST', '/users', { username, password })
    return { res, ...(await res.json()) as { token: string; user: { id: string; username: string } } }
}

beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'friendface-api-'))
    const dbFile = join(dir, 'db.json')
    writeFileSync(dbFile, JSON.stringify({ posts: [{ id: 'seed', author: 'seed', content: 'old', date: 'd', likes: 0 }], users: [] }))
    child = spawn(process.execPath, [serverFile], {
        env: { ...process.env, PORT: String(PORT), DB_FILE: dbFile, TOKEN_SECRET: 'test-secret' },
        stdio: 'ignore',
    })
    await waitUntilUp()
}, 30_000)

afterAll(() => {
    child?.kill()
    setTimeout(() => rmSync(dir, { recursive: true, force: true }), 500)
})

describe("registration and login", () => {
    it("registers a new user and returns a token (201)", async () => {
        const { res, token, user } = await register('alice')
        expect(res.status).toBe(201)
        expect(token).toBeTruthy()
        expect(user.username).toBe('alice')
    })

    it("rejects a duplicate username (409)", async () => {
        await register('dupe')
        expect((await register('dupe')).res.status).toBe(409)
    })

    it("rejects blank credentials (400)", async () => {
        expect((await call('POST', '/users', { username: '  ', password: 'pw' })).status).toBe(400)
        expect((await call('POST', '/users', { username: 'x' })).status).toBe(400)
    })

    it("rejects a malformed JSON body (400)", async () => {
        expect((await call('POST', '/users', undefined, undefined, '{not json')).status).toBe(400)
    })

    it("logs in with the right password (200)", async () => {
        await register('bob', 'correct')
        const res = await call('POST', '/login', { username: 'bob', password: 'correct' })
        expect(res.status).toBe(200)
        expect((await res.json()).token).toBeTruthy()
    })

    it("gives the same 401 for a wrong password and an unknown user", async () => {
        await register('carol', 'correct')
        const wrong = await call('POST', '/login', { username: 'carol', password: 'nope' })
        const unknown = await call('POST', '/login', { username: 'ghost', password: 'nope' })
        expect(wrong.status).toBe(401)
        expect(unknown.status).toBe(401)
        expect(await wrong.json()).toEqual(await unknown.json()) // don't reveal which usernames exist
    })

    it("never exposes the users collection", async () => {
        expect((await call('GET', '/users')).status).toBe(404)
    })
})

describe("post permissions", () => {
    it("lets anyone read posts", async () => {
        const res = await call('GET', '/posts')
        expect(res.status).toBe(200)
        expect(Array.isArray(await res.json())).toBe(true)
    })

    it("rejects writes without a token (401)", async () => {
        expect((await call('POST', '/posts', { id: 'n1', content: 'x' })).status).toBe(401)
    })

    it("rejects a tampered token (401)", async () => {
        const { token } = await register('mallory')
        const [payload, sig] = token.split('.')
        const forged = Buffer.from(JSON.stringify({ sub: 'someone-else', exp: 9999999999 })).toString('base64url')
        expect(payload).not.toBe(forged)
        expect((await call('POST', '/posts', { id: 'n2', content: 'x' }, `${forged}.${sig}`)).status).toBe(401)
    })

    it("lets a logged in user create a post (201)", async () => {
        const { token, user } = await register('poster')
        expect((await call('POST', '/posts', { id: 'p1', authorId: user.id, content: 'hi', likes: 0 }, token)).status).toBe(201)
    })

    it("only lets the author delete their post (403 for others, 200 for the owner)", async () => {
        const owner = await register('owner')
        const other = await register('other')
        // json-server assigns its own id, so use the one it returns
        const created = await (await call('POST', '/posts', { authorId: owner.user.id, content: 'mine', likes: 0 }, owner.token)).json()

        expect((await call('DELETE', `/posts/${created.id}`, undefined, other.token)).status).toBe(403)
        expect((await call('DELETE', `/posts/${created.id}`, undefined, owner.token)).status).toBe(200)
    })
})
