import {defineConfig} from 'vite';



export default defineConfig({
    test: {
        environment: "jsdom",
        exclude: ["e2e/**", "node_modules/**"],
        coverage: {
            provider: "v8",
            reporter: ["text", "html"],
            include: ["src/**/*.{ts,tsx}"],
            exclude: ["src/**/*.test.{ts,tsx}", "src/mocks/**", "src/main.tsx", "src/**/*.d.ts"],
            thresholds: { lines: 50 },
        },
    },
});