/*
 * Vector art (src/assets/art, imported with ?raw) for canvas renderers. The
 * SVG renderer inlines markup directly (ctx.art); canvases need an <img>.
 */

const images = new Map<string, HTMLImageElement>()

/** The art as a decoded-on-demand image, cached per markup string. */
export function artImage(markup: string): HTMLImageElement {
  let img = images.get(markup)
  if (!img) {
    img = new Image()
    // Iconify art is sized 1em; give it real pixels so canvases draw it crisply.
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      markup.replace('width="1em" height="1em"', 'width="256" height="256"'),
    )}`
    images.set(markup, img)
  }
  return img
}

/** Draw square art centred on (x, y), `size` px wide; skipped until it has loaded. */
export function drawArt(
  ctx: CanvasRenderingContext2D,
  markup: string,
  x: number,
  y: number,
  size: number,
): void {
  const img = artImage(markup)
  if (img.complete && img.naturalWidth > 0)
    ctx.drawImage(img, x - size / 2, y - size / 2, size, size)
}
