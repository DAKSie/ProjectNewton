/**
 * Read a design-system color token (e.g. '--accent', '--line') so canvas and
 * WebGL renderers match the active light/dark theme on every frame.
 */
export function themeColor(token: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim()
}
