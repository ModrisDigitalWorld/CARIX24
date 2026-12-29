import { defineConfig } from "vitest/config";
import path from "node:path";
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: { environment: "node", include: ["tests/**/*.test.ts"], testTimeout: 30000, hookTimeout: 60000, env: { JWT_SECRET: "test-secret-test-secret-test-secret-123456", NODE_ENV: "test" } }
});
