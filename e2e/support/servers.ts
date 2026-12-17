import { spawn, type ChildProcess } from 'node:child_process'
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

export const API_URL = 'http://localhost:3000'
export const UI_URL = 'http://localhost:5173'

const root = resolve(import.meta.dirname, '../..')
const children: ChildProcess[] = []
let tempDir: string | undefined

async function waitFor(url: string, timeoutMs = 60_000) {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
        try {
            const res = await fetch(url)
            if (res.ok) return
        } catch {
            // not up yet
        }
        await new Promise((r) => setTimeout(r, 250))
    }
    throw new Error(`Timed out waiting for ${url}`)
}

async function assertPortFree(url: string) {
    try {
        await fetch(url)
    } catch {
        return
    }
    throw new Error(`${url} is already in use; stop any running dev server/API before running e2e`)
}

function start(args: string[], env: NodeJS.ProcessEnv) {
    const child = spawn('npm', args, { cwd: root, env: { ...process.env, ...env }, shell: true, stdio: 'ignore' })
    children.push(child)
}

export async function startServers() {
    await assertPortFree(`${API_URL}/posts`)
    await assertPortFree(UI_URL)

    // run the API on a throwaway copy of db.json so the real one is never modified
    tempDir = mkdtempSync(join(tmpdir(), 'friendface-e2e-'))
    const dbFile = join(tempDir, 'db.json')
    copyFileSync(join(root, 'db.json'), dbFile)

    start(['run', 'server'], { DB_FILE: dbFile })
    start(['run', 'dev'], { VITE_USE_MOCKS: 'false' })
    await Promise.all([waitFor(`${API_URL}/posts`), waitFor(UI_URL)])
}

export function stopServers() {
    for (const child of children) {
        if (child.pid === undefined) continue
        // shell:true on Windows wraps npm in cmd.exe, so kill the whole tree
        if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
        else child.kill('SIGTERM')
    }
    children.length = 0
    if (tempDir) {
        setTimeout(() => rmSync(tempDir!, { recursive: true, force: true }), 1000)
    }
}
