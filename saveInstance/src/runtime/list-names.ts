/**
 * Join saved-view names for a message in the app's language ("A, B and C" in English, the
 * equivalent elsewhere), using the browser's Intl.ListFormat. Falls back to a comma list when
 * ListFormat is missing or the locale is not recognized.
 *
 * Pure, with no jimu or esri imports, so tests/navigation.cjs can run it in Node.
 */
export function listNames (names: string[], locale?: string): string {
  const parts = (names || []).filter((n: string) => typeof n === 'string' && n !== '')
  try {
    const LF = (Intl as any).ListFormat
    if (typeof LF === 'function') return new LF(locale, { style: 'long', type: 'conjunction' }).format(parts)
  } catch (e) { /* unknown locale or no ListFormat: fall through */ }
  return parts.join(', ')
}
