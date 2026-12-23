/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { msw } from 'msw/vite'
import { defineConfig, loadEnv } from 'vite'
import { parseEnv } from './src/lib/env-schema.ts'

export default defineConfig(({ command, mode }) => {
  // Validate configuration before anything is built. loadEnv reads VITE_* from
  // .env files AND the process environment (e.g. Cloudflare Pages variables).
  // `vite build` uses the strict production rules: missing, invalid, unknown or
  // secret-looking variables fail the build here, with a readable message.
  const appEnv = parseEnv(loadEnv(mode, import.meta.dirname, 'VITE_'), {
    production: command === 'build',
  })

  return {
    envDir: import.meta.dirname,
    define: {
      // A compile-time constant (not a runtime value): in personal builds every
      // `__DEMO_BUILD__ && …` becomes `false && …`, and the bundler deletes that
      // code, including lazy imports, so demo-only pages never reach the bundle.
      __DEMO_BUILD__: JSON.stringify(appEnv.appMode === 'demo'),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Serves mockServiceWorker.js in development only (nothing committed to
      // public/, nothing emitted into production builds).
      { ...msw({ mode: 'worker-only' }), apply: 'serve' },
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      // Only this machine can connect (Vite's default, made explicit). For phone
      // testing on a trusted network use `make web-dev-lan` (--host overrides this).
      host: 'localhost',
      port: 5173,
      strictPort: true,
    },
    build: {
      rolldownOptions: {
        output: {
          // Framework code changes rarely; app code changes every deploy. Separate
          // chunks let returning visitors keep the framework cached.
          codeSplitting: {
            groups: [
              {
                name: 'react-vendor',
                test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/,
                priority: 20,
              },
              {
                name: 'ui-vendor',
                test: /node_modules[\\/](@radix-ui|radix-ui|@floating-ui)[\\/]/,
                priority: 10,
              },
            ],
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      coverage: {
        provider: 'v8',
        include: ['src'],
        exclude: ['src/components/ui', 'src/test', 'src/mocks', 'src/main.tsx', '**/*.test.*'],
      },
    },
  }
})
