import { describe, it, expect, beforeEach } from 'vitest'
import authReducer, { setCredentials, logout, saveAuthState, AUTH_STORAGE_KEY } from './authSlice'

const user = { id: "u1", username: "alice" }

describe("authSlice", () => {
    beforeEach(() => localStorage.clear())

    it("setCredentials stores the user and token", () => {
        const state = authReducer({ user: null, token: null }, setCredentials({ user, token: "t" }))
        expect(state).toEqual({ user, token: "t" })
    })

    it("logout clears the user and token", () => {
        expect(authReducer({ user, token: "t" }, logout())).toEqual({ user: null, token: null })
    })

    it("saveAuthState persists a logged in state to localStorage", () => {
        saveAuthState({ user, token: "t" })
        expect(JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)!)).toEqual({ user, token: "t" })
    })

    it("saveAuthState removes the saved login when logged out", () => {
        saveAuthState({ user, token: "t" })
        saveAuthState({ user: null, token: null })
        expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
    })
})
