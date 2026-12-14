// Signal Lock is an original offline word puzzle. A sweep reveals one
// position and filters candidates inconsistent with that signal.
export const channels = {
  LOCAL: {
    length: 4,
    count: 6,
    tries: 4,
    words: 'CAMP LAMP DAMP LIMP LIME TIME TIDE RIDE SIDE SITE LINE LANE',
  },
  RELAY: {
    length: 5,
    count: 8,
    tries: 4,
    words: 'LIGHT MIGHT RIGHT SIGHT NIGHT NORTH WORTH SOUTH SOUND FOUND ROUND POUND',
  },
  ORBIT: {
    length: 6,
    count: 10,
    tries: 3,
    words: 'SIGNAL SINGLE SINGER SILVER SLIVER SHIVER DRIVER DRIVEN FROZEN BROKEN SPOKEN SMOKED',
  },
}
export type Channel = keyof typeof channels
export const levels = Object.keys(channels) as Channel[]
export function likeness(a: string, b: string) {
  return [...a].filter((c, i) => c === b[i]).length
}
export function tune(level: Channel, seed: number, serial: number) {
  let state = seed >>> 0
  function pick(n: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * n)
  }
  const spec = channels[level]
  const pool = spec.words.split(' ')
  const choices = Array.from({ length: spec.count }, () => pool.splice(pick(pool.length), 1)[0])
  const answer = choices[pick(choices.length)]
  return {
    level,
    serial,
    choices,
    answer,
    left: spec.tries,
    history: [] as string[],
    position: pick(spec.length),
    swept: false,
  }
}
export type Round = ReturnType<typeof tune>
export function result(r: Round) {
  const won = r.history.at(-1) === r.answer
  if (!won && r.left) return
  return { won, score: won ? 100 + 25 * r.left + (r.swept ? 0 : 20) : 0 }
}
export function play(r: Round, key: string): Round {
  if (result(r)) return r
  if (key === 'SWEEP' && !r.swept) {
    const positions = Array.from(r.answer, (_, i) => (i + r.position) % r.answer.length)
    const position = positions.find((i) => r.choices.some((w) => w[i] !== r.answer[i])) ?? r.position
    return {
      ...r,
      position,
      swept: true,
      choices: r.choices.filter((w) => w[position] === r.answer[position]),
    }
  }
  if (!r.choices.includes(key)) return r
  return { ...r, left: r.left - 1, history: [...r.history, key], choices: r.choices.filter((w) => w !== key) }
}

export const utilities = [
  { id: 'clock', name: 'CLOCK', icon: 'T', description: 'Countdown, focus and laps' },
  { id: 'bos', name: 'BOS QUARTERMASTER', icon: 'Q', description: 'Supplies, Caps and collectibles' },
].map((t) => ({ ...t, category: 'UTILITIES', version: 1, method: 'Included' }))
export const game = {
  id: 'signal-lock',
  name: 'ROBCO / SIGNAL LOCK',
  icon: 'S',
  category: 'ENTERTAINMENT',
  version: 1,
  method: 'Included',
  description: 'Terminal hacking · offline word puzzle',
}
export const archives = [
  {
    id: 'archive-ncr',
    name: 'NCR',
    icon: 'N',
    price: 25,
    level: 'LOCAL',
    faction: 'New California Republic',
    game: 'Fallout: New Vegas',
    type: 'Terminal',
    title: 'Embassy Report',
    location: 'NCR Embassy, reception desk',
    classification: 'RESTRICTED',
    summary:
      'The embassy flags rising gang activity in Freeside. Ambassador Crocker is still waiting for House to answer his request for a meeting.',
    reference: 'NCR_Embassy_terminal_entries',
  },
  {
    id: 'archive-bos',
    name: 'BROTHERHOOD',
    icon: 'B',
    price: 50,
    level: 'RELAY',
    faction: 'Brotherhood of Steel',
    game: 'Fallout',
    type: 'Holodisk',
    title: 'Maxson log',
    location: 'Lost Hills bunker, from John Maxson',
    classification: 'SECRET',
    summary:
      'The order directs military personnel and their families to leave for Lost Hills on October 25, 2077. Civilians must stay behind for instructions.',
    reference: 'Maxson_log',
  },
  {
    id: 'archive-enclave',
    name: 'ENCLAVE',
    icon: 'E',
    price: 75,
    level: 'ORBIT',
    faction: 'Enclave',
    game: 'Fallout 3',
    type: 'Field research terminal',
    title: 'Field Entry: "Mirelurk"',
    location: 'Springvale power plant outpost',
    classification: 'TOP SECRET',
    summary:
      'A researcher finds signs of both horseshoe crab and blue crab ancestry in mirelurks and proposes a new classification.',
    reference: 'Enclave_field_research_terminal_entries',
  },
].map((t) => ({
  ...t,
  category: 'ARCHIVES',
  version: 1,
  method: 'Win ' + t.level + ' or buy from BOS',
  description: t.title,
  canon: 'Game summary',
}))
