import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettierConfig from "eslint-config-prettier";

export default tseslint.config(
  {
    ignores: [
      "node_modules/**", 
      "dist/**", 
      "build/**", 
      "vite.config.*",
      "vitest.config.*",
      "tsconfig*.json",
      "turbo.json",
      "src/**", 
      "public/**", 
      "gmail-bridge/**", 
      "local-launcher/**",
      "*.sql",
      "commitlint.config.js",
      ".wrangler/**"
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettierConfig,
  {
    files: ["**/*.ts", "**/*.js", "**/*.mjs", "**/*.cjs"],
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }]
    }
  }
);