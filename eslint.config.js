//  @ts-check

import { tanstackConfig } from "@tanstack/eslint-config"
import pluginQuery from "@tanstack/eslint-plugin-query"
import pluginRouter from "@tanstack/eslint-plugin-router"

export default [
  ...tanstackConfig,
  ...pluginQuery.configs["flat/recommended"],
  ...pluginRouter.configs["flat/react-recommended"],
  {
    rules: {
      "import/no-cycle": "off",
      "import/order": "off",
      "import/consistent-type-specifier-style": "off",
      "sort-imports": "off",
      "@typescript-eslint/array-type": "off",
      "@typescript-eslint/require-await": "off",
      "pnpm/json-enforce-catalog": "off",
    },
  },
  {
    ignores: [
      "eslint.config.js",
      ".prettierrc",
      ".output/**",
      "test-results/**",
      ".vitest/**",
      // Copied from their maintainers, unchanged (docs/tooling.md).
      ".agents/skills/**",
      ".claude/skills/**",
    ],
  },
]
