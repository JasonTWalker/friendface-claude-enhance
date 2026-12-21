import { describe, it, expect, vi, beforeEach } from 'vitest'
import postsReducer, { addPost, addPosts, deletePost, updateLikesOnPostById } from './postsSlice'
import type { PostModel } from '../components/post-display-components/Posts'

// Reducers are pure functions: (state, action) => newState. No DOM, no store, no network,
// so these tests run in milliseconds and pinpoint failures exactly.
const post = (id: string, likes = 0): PostModel => ({ id, author: "a", content: "c", date: "d", likes })

describe("postsSlice", () => {
    beforeEach(() => {
        vi.spyOn(console, "log").mockImplementation(() => {}) // reducers log on unknown ids; keep output clean
    })

    it("starts empty", () => {
        expect(postsReducer(undefined, { type: "@@INIT" })).toEqual({ value: [] })
    })

    it("addPost appends a post", () => {
        const state = postsReducer({ value: [post("1")] }, addPost(post("2")))
        expect(state.value.map(p => p.id)).toEqual(["1", "2"])
    })

    it("addPosts replaces the whole list", () => {
        const state = postsReducer({ value: [post("1")] }, addPosts([post("2"), post("3")]))
        expect(state.value.map(p => p.id)).toEqual(["2", "3"])
    })

    it("deletePost removes only the matching post", () => {
        const state = postsReducer({ value: [post("1"), post("2")] }, deletePost("1"))
        expect(state.value.map(p => p.id)).toEqual(["2"])
    })

    it("deletePost with an unknown id leaves the list unchanged", () => {
        // regression: findIndex gave -1 and splice(-1, 1) silently deleted the last post
        const state = postsReducer({ value: [post("1"), post("2")] }, deletePost("nope"))
        expect(state.value.map(p => p.id)).toEqual(["1", "2"])
    })

    it("updateLikesOnPostById sets the like total on the right post", () => {
        const state = postsReducer({ value: [post("1"), post("2")] }, updateLikesOnPostById({ postId: "2", newPostLikes: 5 }))
        expect(state.value.map(p => p.likes)).toEqual([0, 5])
    })

    it("updateLikesOnPostById with an unknown id does not throw or change anything", () => {
        const start = { value: [post("1")] }
        expect(postsReducer(start, updateLikesOnPostById({ postId: "nope", newPostLikes: 5 }))).toEqual(start)
    })

    it("does not mutate the previous state", () => {
        const start = Object.freeze({ value: Object.freeze([post("1")]) as PostModel[] })
        expect(() => postsReducer(start, addPost(post("2")))).not.toThrow()
        expect(start.value).toHaveLength(1)
    })
})
