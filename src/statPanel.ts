import { getTextWidth } from '@evenrealities/pretext'

// Leave the central 144 pixels clear of glyphs for the G2 image container.
export function statPair(left: string, right: string) {
  const pad = Math.max(1, Math.ceil((373 - getTextWidth(left)) / getTextWidth(' ')))
  return left + ' '.repeat(pad) + right
}
