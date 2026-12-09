import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Kept apart from vite.config.js so tests don't load the React Router plugin.
export default defineConfig({
  plugins: [react()],
  test: {
    // Fixed locale and time zone, so expected results are exact.
    env: { TZ: 'UTC', LANG: 'en_US.UTF-8' },
    projects: [
      {
        extends: true,
        test: {
          name: 'logic',
          environment: 'node',
          include: ['src/**/*.test.js', 'scripts/**/*.test.js', 'tests/*.test.js'],
        },
      },
      {
        extends: true,
        test: {
          name: 'components',
          environment: 'jsdom',
          include: ['src/**/*.test.jsx', 'tests/*.test.jsx'],
          setupFiles: ['tests/setup-dom.js'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: [
        'src/lib/**/*.js',
        'src/site/**/*.js',
        'src/toolkit/**/*.js',
        'src/tools/**/tool.js',
      ],
      exclude: ['**/*.test.js'],
      thresholds: { lines: 100 },
    },
  },
})
