export const TABS = ['STAT', 'INV', 'DATA', 'MAP', 'RADIO', 'SYSTEM', 'MSG'] as const
export const TAB_WIDTH = 422
export const CLOCK_X = TAB_WIDTH + 2
export const CLOCK_WIDTH = 576 - CLOCK_X

// Keep all labels in the same order. Only the selection brackets move.
export function tabStrip(index: number) {
  return TABS.map((name, i) => i === index ? `[${name}]` : name).join('  ')
}

export function clockStrip(d: Date) {
  const two = (n: number) => String(n).padStart(2, '0')
  const month = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][d.getMonth()]
  return `${two(d.getDate())} ${month}  ${two(d.getHours())}:${two(d.getMinutes())}`
}

export function calendarDirection(action: string) {
  return action === 'up' ? -1 : action === 'down' ? 1 : 0
}
