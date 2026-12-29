import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import pkg from './package.json' with { type: 'json' }

const build = process.env.GITHUB_SHA?.slice(0, 7) ?? 'dev'

/**
 * Blocks foreign scripts and requests to other sites, so a compromised dependency cannot quietly send
 * out what was read from the scooter. It does not cover opening another page. Left out in dev, where
 * Vite injects inline code.
 */
const contentPolicy: Plugin = {
  name: 'content-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: "default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'",
      },
      injectTo: 'head-prepend',
    },
  ],
}

export default defineConfig({
  plugins: [contentPolicy],
  // GitHub Pages serves the project from /<repo>/, and the path is case-sensitive.
  base: '/TeverunApp/',
  define: {
    __APP_VERSION__: JSON.stringify(`${pkg.version}+${build}`),
    __BUILT_AT__: JSON.stringify(new Date().toISOString()),
  },
  build: { target: 'es2023' },
  test: { include: ['src/**/*.test.ts'] },
})
