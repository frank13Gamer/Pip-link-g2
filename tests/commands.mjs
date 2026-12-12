import assert from 'node:assert/strict'
import test from 'node:test'
import { getTextWidth } from '@evenrealities/pretext'
import { matches, parseCommand } from '../src/voice.ts'
import { TABS, TAB_WIDTH, CLOCK_WIDTH, CLOCK_X, tabStrip, clockStrip } from '../src/hudHeader.ts'

test('commands normalize speech and preserve target scope', () => {
  for (const [phrase, tab] of [['Open STAT', 'STAT'], ['Hey Pip-Boy, open inventory!', 'INV'], ['open radio', 'RADIO']])
    assert.deepEqual(parseCommand(phrase), { kind: 'tab', tab })
  for (const phrase of ['Open quests', 'Show my quests', 'Open quest log'])
    assert.equal(parseCommand(phrase)?.kind, 'quests')
  assert.equal(parseCommand('How many quests do I have?')?.kind, 'questCount')
  assert.equal(parseCommand('Show my status')?.kind, 'status')
  assert.deepEqual(parseCommand('Add quest Repair the gate.'), {kind: 'addQuest', text: 'Repair the gate'})
  assert.deepEqual(parseCommand('Complete quest Repair the gate.'), {kind: 'complete', query: 'repair the gate', questOnly: true})
})

test('reject incomplete, unsupported and invalid instructions', () => {
  for (const text of ['Add quest', 'Complete quest', 'Start a timer for', 'Set timer for many minutes',
    'Start timer for 0 minutes', 'Start timer for 4 hours', 'Delete quest done', 'Delete all quests'])
    assert.equal(parseCommand(text), null, text)
  assert.equal(parseCommand('Start a timer for twenty-five minutes')?.minutes, 25)
  assert.equal(parseCommand('Start a timer for an hour')?.minutes, 60)
})

test('ambiguous names and duplicates remain unresolved until confirmed', () => {
  const names = ['Pack lunch', 'Pack maps', 'Repack gear', 'Pack maps']
  const find = q => matches(q, names, x => x)
  assert.equal(find('pack').length, 3)
  assert.equal(find('pack maps').length, 2)
  assert.deepEqual(find('pack lunch'), ['Pack lunch'])
  assert.deepEqual(find('map'), [])
})

test('all six tabs stay in fixed order and fit beside every calendar month', () => {
  assert.equal(CLOCK_X + CLOCK_WIDTH, 576)
  for (const [index, tab] of TABS.entries()) {
    const strip = tabStrip(index)
    assert.ok(strip.includes('[' + tab + ']'))
    assert.equal(strip.replace(/[\[\]]/g, ''), TABS.join('  '))
    assert.ok(getTextWidth(strip) < TAB_WIDTH - 16)
  }
  for (let month = 0; month < 12; month++) {
    const time = clockStrip(new Date(2026, month, 28, 23, 58))
    assert.ok(getTextWidth(time) < CLOCK_WIDTH - 16, time)
  }
})
