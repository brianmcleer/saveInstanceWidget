/**
 * Map navigation helpers for loading a saved view, following Esri's guidance on
 * cancelling async work:
 * https://developers.arcgis.com/javascript/latest/async-cancellation-with-abortcontroller/
 *
 * Pure functions with no jimu or esri imports, so tests/navigation.cjs can run them in Node.
 */

/**
 * True when a rejected goTo() was cancelled on purpose rather than failing. Esri: a goTo cancelled
 * with its AbortSignal rejects with AbortError, and a pending goTo replaced by a newer one rejects
 * with view:goto-interrupted. Neither is a failure.
 */
export function isCancelledNavigation (err: any): boolean {
  const name = err && typeof err === 'object' ? err.name : undefined
  return name === 'AbortError' || name === 'view:goto-interrupted'
}

/**
 * The person's reduced-motion setting. The SDK already reduces goTo() animation for this in 2D
 * MapViews; passing animate: false as well covers 3D SceneViews, which Esri does not list.
 */
export function prefersReducedMotion (win: any = typeof window !== 'undefined' ? window : undefined): boolean {
  try {
    return !!(win && typeof win.matchMedia === 'function' && win.matchMedia('(prefers-reduced-motion: reduce)').matches)
  } catch (e) {
    return false
  }
}

/** goTo() options: always the signal; animate: false only when motion should be reduced. */
export function goToOptions (signal: AbortSignal, reduceMotion: boolean): { signal: AbortSignal, animate?: boolean } {
  return reduceMotion ? { signal, animate: false } : { signal }
}

export interface LoadTracker {
  /** Cancel the load in progress, if any, and start a new one. */
  start: () => AbortController
  /** Whether this load is still the newest one. */
  isCurrent: (c: AbortController) => boolean
  /** Mark this load finished, if it is still the newest one. */
  finish: (c: AbortController) => void
  /** Cancel whatever is running (the widget is closing). */
  cancelAll: () => void
}

/** One load at a time: starting a new load cancels the old one, and closing the widget cancels all. */
export function createLoadTracker (): LoadTracker {
  let current: AbortController | null = null
  return {
    start: () => {
      if (current) current.abort()
      current = new AbortController()
      return current
    },
    isCurrent: (c: AbortController) => c === current,
    finish: (c: AbortController) => { if (c === current) current = null },
    cancelAll: () => {
      if (current) current.abort()
      current = null
    }
  }
}
