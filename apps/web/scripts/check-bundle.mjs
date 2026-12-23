#!/usr/bin/env node
/**
 * Inspect a production build (the files users actually download) for things
 * that must never ship. Runs in CI for both variants and in `make web-check`.
 *
 *   node scripts/check-bundle.mjs <dist-dir> <demo|personal> [expected-api-url]
 *
 * Exit code 0 = clean, 1 = problems found (each one is printed), 2 = bad usage.
 * Plain Node, no dependencies, so it can't be broken by the code it checks.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const [distDir, mode, expectedApiUrl] = process.argv.slice(2)
if (!distDir || !['demo', 'personal'].includes(mode)) {
  console.error('usage: check-bundle.mjs <dist-dir> <demo|personal> [expected-api-url]')
  process.exit(2)
}

/** Rules for every build. */
const ALWAYS = [
  // MSW must only exist in the dev server and tests.
  { name: 'MSW mock code', pattern: /mockServiceWorker|setupWorker|startMockWorker/ },
  // Local URLs mean a dev default leaked. React Router uses the bare string
  // "http://localhost" as a dummy base for `new URL()`, never as a request
  // target, so exactly that string (no port, no path) is allowed.
  {
    name: 'localhost URL',
    pattern: /(?:https?:)?\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])[^\s`'"]*/,
    allow: (found) => found === 'http://localhost',
  },
  { name: 'Google API key', pattern: /AIza[0-9A-Za-z_-]{35}/ },
  { name: 'Supabase secret key', pattern: /sb_secret_[0-9A-Za-z_-]+/ },
  { name: 'private key', pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
]

/** Extra rules for the personal build: no demo-only AI Sandbox code or copy. */
const PERSONAL_ONLY = [
  { name: 'AI Sandbox (demo-only)', pattern: /AI Sandbox|SandboxPage|["'`]\/sandbox\b/ },
  { name: 'Gemini reference (demo-only)', pattern: /Gemini/i },
]

const FORBIDDEN_FILES = [
  { name: 'MSW worker file', pattern: /mockServiceWorker\.js$/ },
  { name: 'source map (exposes source)', pattern: /\.map$/ },
]

const TEXT_FILE = /\.(?:html|js|mjs|css|json|svg|txt|webmanifest)$/

function listFiles(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    return statSync(path).isDirectory() ? listFiles(path) : [path]
  })
}

let files
try {
  files = listFiles(distDir)
} catch {
  console.error(`check-bundle: cannot read ${distDir}. Build first.`)
  process.exit(2)
}

const problems = []
const rules = mode === 'personal' ? [...ALWAYS, ...PERSONAL_ONLY] : ALWAYS
let bundledText = ''

for (const file of files) {
  const shown = relative(distDir, file)
  for (const { name, pattern } of FORBIDDEN_FILES) {
    if (pattern.test(file)) problems.push(`${name}: ${shown}`)
  }
  if (!TEXT_FILE.test(file)) continue

  const text = readFileSync(file, 'utf8')
  bundledText += text
  for (const { name, pattern, allow } of rules) {
    const match = new RegExp(pattern.source, pattern.flags + 'g')
    for (const found of text.matchAll(match)) {
      if (allow?.(found[0])) continue
      const start = Math.max(0, found.index - 40)
      const context = text.slice(start, found.index + found[0].length + 40).replace(/\s+/g, ' ')
      problems.push(`${name} in ${shown}: …${context}…`)
    }
  }
}

// Sanity checks, so an empty or wrongly configured build can't pass by accident.
if (!files.some((f) => f.endsWith('index.html'))) problems.push('no index.html in the build')
if (!files.some((f) => f.endsWith('.js'))) problems.push('no JavaScript in the build')
if (expectedApiUrl && !bundledText.includes(expectedApiUrl)) {
  problems.push(`expected API URL ${expectedApiUrl} not found: was the build configured?`)
}

if (problems.length > 0) {
  console.error(`✗ ${mode} build (${distDir}): ${problems.length} problem(s)`)
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}
console.log(`✓ ${mode} build (${distDir}): ${files.length} files inspected, no problems`)
