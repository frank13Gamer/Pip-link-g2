/** Keep phone navigation independent so editing a task never moves the glasses cursor. */
export function setupTerminal() {
  const pages = Array.from(document.querySelectorAll<HTMLElement>('main section'))
  const tabs = document.getElementById('tabs')!
  const sections = document.getElementById('sections')!
  const last = new Map<string, HTMLElement>()

  function button(label: string, select: () => void) {
    const el = document.createElement('button')
    el.textContent = label
    el.onclick = select
    return el
  }

  function show(page: HTMLElement) {
    const tab = page.dataset.tab!
    last.set(tab, page)
    for (const p of pages) p.hidden = p !== page
    for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.textContent === tab))
    const siblings = pages.filter(p => p.dataset.tab === tab)
    if (sections.dataset.tab !== tab) {
      sections.dataset.tab = tab
      sections.replaceChildren(...(siblings.length < 2 ? [] :
        siblings.map(p => button(p.dataset.label!, () => show(p)))))
    }
    for (const b of sections.children) b.setAttribute('aria-pressed', String(b.textContent === page.dataset.label))
    page.dispatchEvent(new Event('terminalshow', { bubbles: true }))
    window.scrollTo(0, 0)
  }

  for (const tab of new Set(pages.map(p => p.dataset.tab!))) {
    const first = pages.find(p => p.dataset.tab === tab)!
    tabs.append(button(tab, () => show(last.get(tab) ?? first)))
  }
  document.getElementById('voiceShortcut')!.onclick = () => show(pages.find(p => p.dataset.label === 'VOICE')!)
  show(pages.find(p => p.dataset.label === 'QUESTS')!)

  const clock = document.getElementById('clock')!
  function tick() { clock.textContent = new Date().toTimeString().slice(0, 5) }
  tick()
  window.setInterval(tick, 10000)
  for (const field of document.querySelectorAll<HTMLInputElement>('[placeholder]')) {
    if (!field.hasAttribute('aria-label')) field.setAttribute('aria-label', field.placeholder)
  }
  return (tab: string, label?: string) => {
    const page = pages.find(p => p.dataset.tab === tab && (!label || p.dataset.label === label))
    if (page) show(page)
  }
}
