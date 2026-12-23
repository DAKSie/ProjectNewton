const cache = new Map<string, string>()
let observing = false

/**
 * Read a design-system color token (e.g. '--accent', '--line') so canvas and
 * WebGL renderers match the active light/dark theme. Renderers call this every
 * frame, so values are cached and the cache is dropped whenever the <html>
 * class (the theme switch) changes — no forced style reads per frame.
 */
export function themeColor(token: string): string {
  if (!observing) {
    observing = true
    new MutationObserver(() => cache.clear()).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
  }
  let value = cache.get(token)
  if (value === undefined) {
    value = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
    cache.set(token, value)
  }
  return value
}
