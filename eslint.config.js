import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'

export default [
  {
    ignores: [
      'dist/**',
      'coverage/**',
      '.react-router/**',
      'test-results/**',
      'playwright-report/**',
    ],
  },
  js.configs.recommended,
  // Only for React code: Playwright fixtures also call a function named `use`.
  { ...reactHooks.configs.flat.recommended, files: ['src/**/*.{js,jsx}'] },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: globals.browser,
    },
  },
  {
    // Tool browser tests (tool.e2e.js in a tool's folder) run in Playwright, on Node.
    files: ['*.config.js', 'scripts/**', 'tests/**', 'src/tools/*/*/tool.e2e.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['scripts/sw-template.js'],
    languageOptions: { globals: globals.serviceworker },
  },
  prettier,
]
