// Row-major cells in Frankie's four apparel sheets. Keep the four legacy
// inventory IDs so owned items, equipped slots and ledger references survive.
const garments = [
  ['vaultSuit', 'Vault Suit'],
  ['coil', 'Power Armor'],
  ['dust', 'NCR Ranger'],
  ['leather', 'Leather Armor'],
  ['armoredVault', 'Armored Vault Suit'],
  ['raider', 'Raider Armor'],
  ['combat', 'Combat Armor'],
  ['tunnel', 'Tunnel Snake'],
  ['trooper', 'NCR Trooper'],
  ['lab', 'Vault Lab Coat'],
  ['stranger', 'Mysterious Stranger'],
  ['scribe', 'Brotherhood Scribe'],
  ['enclaveArmor', 'Enclave Armor'],
  ['stealth', 'Chinese Stealth Suit'],
  ['minuteman', 'Minuteman'],
  ['post', 'Regulator'],
  ['relaySuit', 'NCR Grunt'],
  ['tesla', 'Tesla Armor'],
  ['santa', 'Santa Claus'],
  ['elf', 'Holiday Elf'],
  ['sweater', 'Holiday Sweater'],
  ['reindeer', 'Reindeer'],
  ['nutcracker', 'Nutcracker'],
  ['snowman', 'Snowman'],
]
export const outfits = garments.map(([id, name], index) => ({ id, name, index }))

export const injuries = [
  'Both arms',
  'Both legs',
  'All four limbs',
  'Head and arms',
  'Left side',
  'Full body',
  'Head',
  'Left arm',
  'Right arm',
  'Torso',
  'Left leg',
  'Right leg',
] as const
export type Injury = (typeof injuries)[number]
export function cellFor(id: string, injury?: Injury) {
  const cell = injury ? 24 + injuries.indexOf(injury) : outfits.find((o) => o.id === id)?.index
  if (cell === undefined) return
  return { sheet: Math.floor(cell / 6) + 1, x: (cell % 3) * 384, y: Math.floor((cell % 6) / 3) * 432 }
}
let sheet: HTMLImageElement | undefined
export async function artwork(id: string, injury?: Injury) {
  const cell = cellFor(id, injury)
  if (!cell) return
  const src = './wardrobe/' + cell.sheet + '.webp'
  if (sheet?.getAttribute('src') !== src) {
    sheet = new Image()
    sheet.src = src
  }
  const image = sheet
  await image.decode()
  return { ...cell, image }
}
export function dress(c: CanvasRenderingContext2D, art: Awaited<ReturnType<typeof artwork>>) {
  if (!art) return
  c.fillStyle = '#000'
  c.fillRect(0, 0, c.canvas.width, c.canvas.height)
  c.imageSmoothingQuality = 'high'
  c.drawImage(art.image, art.x, art.y, 384, 384, 0, 0, c.canvas.width, c.canvas.height)
}
