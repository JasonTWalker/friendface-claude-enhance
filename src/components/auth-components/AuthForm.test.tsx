import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MemoryRouter } from 'react-router'
import { Provider } from 'react-redux'
import AuthForm from './AuthForm'
import { store } from '../../app/store'
import { logout } from '../../features/authSlice'

// The API call is the only thing stubbed: AuthForm is tested as a user would use it,
// found by label/role rather than by CSS class or component internals.
function setup(onSubmit = vi.fn()) {
    render(
        <MemoryRouter>
            <Provider store={store}>
                <AuthForm heading="Log in" submitLabel="Log in" onSubmit={onSubmit} />
            </Provider>
        </MemoryRouter>
    )
    return { onSubmit, user: userEvent.setup() }
}

afterEach(() => {
    store.dispatch(logout())
    cleanup()
})

describe("AuthForm", () => {
    it("shows an error and does not submit when fields are empty", async () => {
        const { onSubmit, user } = setup()
        await user.click(screen.getByRole("button", { name: "Log in" }))
        expect(screen.getByRole("alert")).toHaveTextContent("You must provide a username and password!")
        expect(onSubmit).not.toHaveBeenCalled()
    })

    it("submits trimmed credentials and stores the returned login", async () => {
        const onSubmit = vi.fn().mockResolvedValue({ user: { id: "u1", username: "alice" }, token: "tok" })
        const { user } = setup(onSubmit)
        await user.type(screen.getByLabelText("Username"), "  alice ")
        await user.type(screen.getByLabelText("Password"), "secret")
        await user.click(screen.getByRole("button", { name: "Log in" }))

        expect(onSubmit).toHaveBeenCalledWith({ username: "alice", password: "secret" })
        expect(store.getState().auth).toEqual({ user: { id: "u1", username: "alice" }, token: "tok" })
    })

    it("displays the server's error message", async () => {
        const { user } = setup(vi.fn().mockRejectedValue({ status: 401, data: { message: "Invalid username or password" } }))
        await user.type(screen.getByLabelText("Username"), "alice")
        await user.type(screen.getByLabelText("Password"), "wrong")
        await user.click(screen.getByRole("button", { name: "Log in" }))
        expect(await screen.findByRole("alert")).toHaveTextContent("Invalid username or password")
        expect(store.getState().auth.token).toBeNull()
    })

    it("falls back to a generic message for unexpected errors", async () => {
        const { user } = setup(vi.fn().mockRejectedValue(new Error("network down")))
        await user.type(screen.getByLabelText("Username"), "alice")
        await user.type(screen.getByLabelText("Password"), "pw")
        await user.click(screen.getByRole("button", { name: "Log in" }))
        expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong, please try again.")
    })

    it("disables the button while the request is in flight", async () => {
        let finish!: (v: unknown) => void
        const { user } = setup(vi.fn().mockReturnValue(new Promise(r => { finish = r })))
        await user.type(screen.getByLabelText("Username"), "alice")
        await user.type(screen.getByLabelText("Password"), "pw")
        await user.click(screen.getByRole("button", { name: "Log in" }))
        expect(screen.getByRole("button", { name: "Log in" })).toBeDisabled()
        finish({ user: { id: "u1", username: "alice" }, token: "t" })
        expect(await screen.findByRole("button", { name: "Log in" })).toBeEnabled()
    })
})
