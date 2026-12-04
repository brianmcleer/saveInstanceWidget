// node tests/strings.cjs [path to the host's typescript package]
// Text the person sees comes from the translation file, in the app's language, and every key the
// widget asks for exists.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require(process.argv[2] || 'typescript')
require.extensions['.ts'] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText, file)
const { listNames } = require('../src/runtime/list-names.ts')
const messages = require('../src/runtime/translations/default.ts').default
const widget = fs.readFileSync(path.join(__dirname, '../src/runtime/widget.tsx'), 'utf8')

const tests = []
const test = (name, fn) => tests.push([name, fn])

test('names are joined the way the app language joins a list', () => {
  assert.equal(listNames(['A'], 'en'), 'A')
  assert.equal(listNames(['A', 'B'], 'en'), 'A and B')
  assert.equal(listNames(['A', 'B', 'C'], 'en-US'), 'A, B, and C')
  assert.equal(listNames(['A', 'B'], 'de'), 'A und B')
  assert.equal(listNames(['A', 'B'], 'es'), 'A y B')
  assert.equal(listNames(['A', 'B'], undefined).length > 0, true, 'no locale yet: the browser default')
  assert.equal(listNames(['A', '', 'B'], 'en'), 'A and B', 'empty names are skipped')
  assert.equal(listNames([], 'en'), '')
  assert.equal(listNames(['A', 'B'], 'not a locale!!'), 'A, B', 'a bad locale falls back to commas')
})

test('every translate() key in widget.tsx exists in translations/default.ts', () => {
  const keys = [...widget.matchAll(/translate\('([A-Za-z0-9_]+)'/g)].map(m => m[1])
  assert.ok(keys.length > 40, `found ${keys.length} keys`)
  const missing = [...new Set(keys)].filter(k => typeof messages[k] !== 'string')
  assert.deepEqual(missing, [])
})

test('no English left in widget.tsx where the person reads it', () => {
  assert.doesNotMatch(widget, /'all-instances'/, 'the Download all file name')
  assert.doesNotMatch(widget, /'”, “'/, 'names joined with English-style quotes')
  assert.doesNotMatch(widget, /name: '…'/, 'placeholder names in the action reference')
})

test('the new strings read the way they are used', () => {
  assert.equal(messages.downloadAllFileName, 'all-instances', 'English file name unchanged')
  assert.match(messages.replaceConfirmMany, /\{names\}/)
  for (const k of ['legendLoad', 'legendRename', 'legendDownload', 'legendClearGraphics', 'legendDelete']) {
    assert.equal(typeof messages[k], 'string', k)
    assert.doesNotMatch(messages[k], /[{}…“”]/, `${k} has no placeholder left`)
  }
})

;(async () => {
  let failed = 0
  for (const [name, fn] of tests) {
    try { await fn(); console.log(`ok   ${name}`) } catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.message}`) }
  }
  console.log(`\n${tests.length - failed} of ${tests.length} passed`)
  process.exitCode = failed ? 1 : 0
})()
