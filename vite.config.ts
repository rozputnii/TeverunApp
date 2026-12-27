import { defineConfig } from 'vitest/config'
import pkg from './package.json' with { type: 'json' }

const build = process.env.GITHUB_SHA?.slice(0, 7) ?? 'dev'

export default defineConfig({
  // GitHub Pages serves the project from /<repo>/, and the path is case-sensitive.
  base: '/TeverunApp/',
  define: { __APP_VERSION__: JSON.stringify(`${pkg.version}+${build}`) },
  build: { target: 'es2023' },
  test: { include: ['src/**/*.test.ts'] },
})
