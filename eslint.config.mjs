import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  {
    files: ["src/domain/**/*.ts", "tests/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: ["@/backend/**", "@/frontend/**", "@/app/**", "@supabase/*", "react", "next", "next/*"],
      }],
    },
  },
  {
    files: ["src/frontend/**/*.{ts,tsx}", "src/app/**/*.tsx"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: ["@supabase/*", "@/backend/supabase", "@/backend/repositories/**", "@/backend/controllers/**"],
      }],
    },
  },
  {
    files: ["src/backend/**/*.ts", "tests/backend/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: ["@/frontend/**", "@/app/**"] }],
    },
  },
]);
