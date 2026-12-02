import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // jsdom : un DOM minimal, pour tester les composants et les hooks React.
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
