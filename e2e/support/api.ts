import { API_URL } from './servers.ts'

export interface Session {
    user: { id: string; username: string }
    token: string
}

export const PASSWORD = 'e2e-password'

let counter = 0
export const uniqueName = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++counter}`

export async function registerUser(username: string, password = PASSWORD): Promise<Session> {
    const res = await fetch(`${API_URL}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
    })
    if (!res.ok) throw new Error(`register ${username} failed: ${res.status}`)
    return res.json() as Promise<Session>
}

export async function createPost(session: Session, content: string) {
    const res = await fetch(`${API_URL}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
        body: JSON.stringify({
            id: crypto.randomUUID(),
            author: session.user.username,
            authorId: session.user.id,
            content,
            date: new Date().toISOString(),
            likes: 0,
        }),
    })
    if (!res.ok) throw new Error(`create post failed: ${res.status}`)
}
