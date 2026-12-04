// node tests/navigation.cjs [path to the host's typescript package]
// Loading a saved view: one load at a time, cancelled work is not a failure, and reduced motion
// turns the map animation off. Follows Esri's guidance on AbortController and goTo().
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require(process.argv[2] || 'typescript')
require.extensions['.ts'] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText, file)
const N = require('../src/runtime/navigation.ts')

const tests = []
const test = (name, fn) => tests.push([name, fn])

// A stand-in for view.goTo(): it waits until its signal aborts or the test lets it finish,
// the way the real one rejects with AbortError when its signal fires.
function fakeView () {
  const calls = []
  return {
    calls,
    goTo (target, options) {
      return new Promise((resolve, reject) => {
        const call = { target, options, finish: resolve }
        calls.push(call)
        if (options && options.signal) {
          if (options.signal.aborted) { reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })); return }
          options.signal.addEventListener('abort', () => reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })))
        }
      })
    }
  }
}

// The same steps loadInstance() takes around the goTo, without React.
async function load (tracker, view, target, reduce, log) {
  const ctrl = tracker.start()
  log.push(`spinner on ${target}`)
  let failed = false
  try {
    await view.goTo(target, N.goToOptions(ctrl.signal, reduce))
  } catch (e) {
    if (!N.isCancelledNavigation(e)) failed = true
  } finally {
    if (tracker.isCurrent(ctrl)) log.push(`spinner off ${target}`)
    tracker.finish(ctrl)
  }
  if (ctrl.signal.aborted) { log.push(`quiet ${target}`); return }
  log.push(failed ? `warning ${target}` : `loaded ${target}`)
}

test('cancelled and interrupted navigation are not failures; real errors are', () => {
  assert.equal(N.isCancelledNavigation(Object.assign(new Error('x'), { name: 'AbortError' })), true)
  assert.equal(N.isCancelledNavigation({ name: 'view:goto-interrupted', message: 'Goto was interrupted' }), true)
  assert.equal(N.isCancelledNavigation(new Error('Network error')), false)
  assert.equal(N.isCancelledNavigation({ name: 'request:server' }), false)
  assert.equal(N.isCancelledNavigation(null), false)
  assert.equal(N.isCancelledNavigation(undefined), false)
  assert.equal(N.isCancelledNavigation('AbortError'), false, 'a bare string is not an error object')
})

test('goTo always gets the signal; animation is off only under reduced motion', () => {
  const c = new AbortController()
  assert.deepEqual(N.goToOptions(c.signal, false), { signal: c.signal })
  assert.deepEqual(N.goToOptions(c.signal, true), { signal: c.signal, animate: false })
})

test('reduced motion is read from the media query, and never throws', () => {
  const win = (matches) => ({ matchMedia: (q) => { assert.equal(q, '(prefers-reduced-motion: reduce)'); return { matches } } })
  assert.equal(N.prefersReducedMotion(win(true)), true)
  assert.equal(N.prefersReducedMotion(win(false)), false)
  assert.equal(N.prefersReducedMotion({}), false, 'no matchMedia')
  assert.equal(N.prefersReducedMotion(undefined), false, 'no window')
  assert.equal(N.prefersReducedMotion({ matchMedia: () => { throw new Error('blocked') } }), false)
})

test('a second load cancels the first: the first says nothing and leaves the spinner to the second', async () => {
  const tracker = N.createLoadTracker(); const view = fakeView(); const log = []
  const first = load(tracker, view, 'A', false, log)
  const second = load(tracker, view, 'B', false, log)
  await first
  assert.equal(view.calls[0].options.signal.aborted, true, 'the first goTo was cancelled')
  assert.deepEqual(log, ['spinner on A', 'spinner on B', 'quiet A'])
  view.calls[1].finish()
  await second
  assert.deepEqual(log, ['spinner on A', 'spinner on B', 'quiet A', 'spinner off B', 'loaded B'])
})

test('closing the widget cancels the load in progress and says nothing', async () => {
  const tracker = N.createLoadTracker(); const view = fakeView(); const log = []
  const p = load(tracker, view, 'A', false, log)
  tracker.cancelAll()
  await p
  assert.deepEqual(log, ['spinner on A', 'quiet A'], 'no spinner change and no message after close')
})

test('a goTo interrupted by something else still counts as loaded', async () => {
  const tracker = N.createLoadTracker(); const log = []
  const view = { goTo: () => Promise.reject({ name: 'view:goto-interrupted' }) }
  await load(tracker, view, 'A', false, log)
  assert.deepEqual(log, ['spinner on A', 'spinner off A', 'loaded A'])
})

test('a real goTo failure still warns', async () => {
  const tracker = N.createLoadTracker(); const log = []
  const view = { goTo: () => Promise.reject(new Error('Projection failed')) }
  await load(tracker, view, 'A', false, log)
  assert.deepEqual(log, ['spinner on A', 'spinner off A', 'warning A'])
})

test('widget.tsx uses the helpers on every goTo and cancels on close', () => {
  const src = fs.readFileSync(require('node:path').join(__dirname, '../src/runtime/widget.tsx'), 'utf8')
  const gotos = src.match(/view\.goTo\([^)]*\)[^)]*\)/g) || []
  assert.equal(gotos.length, 2, 'two goTo calls')
  for (const g of gotos) assert.match(g, /, options\)$/, `goTo without the signal options: ${g}`)
  assert.match(src, /goToOptions\(load\.signal, prefersReducedMotion\(\)\)/)
  assert.match(src, /loadTracker\.cancelAll\(\)/)
  assert.match(src, /isCancelledNavigation\(e\)/)
  assert.doesNotMatch(src, /e\?\.name !== 'AbortError'/, 'the old AbortError-only check is gone')
})

;(async () => {
  let failed = 0
  for (const [name, fn] of tests) {
    try { await fn(); console.log(`ok   ${name}`) } catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.message}`) }
  }
  console.log(`\n${tests.length - failed} of ${tests.length} passed`)
  process.exitCode = failed ? 1 : 0
})()
