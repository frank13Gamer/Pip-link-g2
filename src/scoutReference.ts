import { dress, type artwork } from './wardrobe'
/** Preserve the reference's framing. The G2 reads brightness against black. */
export function drawCondition(
  c: CanvasRenderingContext2D,
  portrait: HTMLImageElement,
  art: Awaited<ReturnType<typeof artwork>>,
) {
  const { width, height } = c.canvas
  c.imageSmoothingQuality = 'high'
  c.drawImage(portrait, 0, 0, width, height)
  dress(c, art)
  // Use green as luminance so the phosphor lines survive 4-bit quantization.
  const pixels = c.getImageData(0, 0, width, height)
  const data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 2] = data[i + 1]
  }
  c.putImageData(pixels, 0, 0)
}
