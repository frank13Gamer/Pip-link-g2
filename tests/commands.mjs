import assert from 'node:assert/strict'
import test from 'node:test'
import { getTextWidth } from '@evenrealities/pretext'
import { matches, parseCommand } from '../src/voice.ts'
import { TABS, TAB_WIDTH, CLOCK_WIDTH, CLOCK_X, tabStrip, clockStrip } from '../src/hudHeader.ts'
import { mediaWireCommand, playbackPosition } from '../src/mediaBridge.ts'
import { mediaSnapshotAccepted, mediaSnapshotUsable, mediaBridgeKeyAccepted, mediaHandshakeProtocols, mediaHandshakeAccepted } from '../src/mediaBridge.ts'

test('media commands map only supported player controls', () => {
  assert.deepEqual(mediaWireCommand('play_pause'), { type: 'play_pause' })
  assert.deepEqual(mediaWireCommand('seek_forward:10'), { type: 'seek', seconds: 10 })
  assert.deepEqual(mediaWireCommand('seek_backward:10'), { type: 'seek', seconds: -10 })
  assert.equal(mediaWireCommand('seek_forward:999999'), null)
  assert.equal(mediaWireCommand('shell rm -rf /'), null)
})

test('media snapshots require the paired ROB-CO Link identity', () => {
  assert.equal(mediaSnapshotAccepted({ app: 'robco-link', version: 1 }), true)
  assert.equal(mediaSnapshotAccepted({ app: 'glance-companion', version: 1 }), false)
  assert.equal(mediaSnapshotAccepted({ app: 'robco-link', version: 2 }), false)
  assert.equal(mediaSnapshotAccepted(null), false)
})

test('usable media snapshots require correctly typed media state', () => {
  const snapshot = { app: 'robco-link', version: 1, title: 'Song', artist: 'Artist', isPlaying: true, position: 1000, duration: 9000 }
  assert.equal(mediaSnapshotUsable(snapshot), true)
  assert.equal(mediaSnapshotUsable({ ...snapshot, isPlaying: 'yes' }), false)
  assert.equal(mediaSnapshotUsable({ ...snapshot, duration: '9000' }), false)
  assert.equal(mediaSnapshotUsable({ app: 'robco-link', version: 1, error: 'no session' }), false)
})

test('media bridge pairing accepts only 12 hexadecimal characters', () => {
  assert.equal(mediaBridgeKeyAccepted('A1B2C3D4E5F6'), true)
  assert.equal(mediaBridgeKeyAccepted('not-a-code'), false)
  assert.equal(mediaBridgeKeyAccepted('a1b2c3d4e5f'), false)
})

test('media WebSocket handshake offers an acceptable protocol', () => {
  assert.deepEqual(mediaHandshakeProtocols('a1b2c3d4e5f6'), ['robco.a1b2c3d4e5f6', 'robco.v1'])
  assert.equal(mediaHandshakeAccepted('robco.a1b2c3d4e5f6', ['robco.a1b2c3d4e5f6', 'robco.v1']), true)
  assert.equal(mediaHandshakeAccepted('robco.v1', ['robco.a1b2c3d4e5f6', 'robco.v1']), true)
  assert.equal(mediaHandshakeAccepted('other.v1', ['robco.a1b2c3d4e5f6', 'robco.v1']), false)
})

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
    'Start timer for 0 minutes', 'Start timer for 4 hours', 'Delete quest', 'Delete all quests'])
    assert.equal(parseCommand(text), null, text)
  assert.equal(parseCommand('Start a timer for twenty-five minutes')?.minutes, 25)
  assert.equal(parseCommand('Start a timer for an hour')?.minutes, 60)
})

test('ambiguous names and duplicates never pick the first match', () => {
  const names = ['Pack lunch', 'Pack maps', 'Repack gear', 'Pack maps']
  const find = q => matches(q, names, x => x)
  assert.equal(find('pack').length, 3)
  assert.equal(find('pack maps').length, 2)
  assert.deepEqual(find('pack lunch'), ['Pack lunch'])
  assert.deepEqual(find('map'), [])
})

test('all seven tabs stay in fixed order and fit beside every calendar month', () => {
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

test('media progress follows playback rate and respects pauses, live streams and boundaries', () => {
  assert.equal(playbackPosition(1000, 60000, 1.5, 2000), 4000)
  assert.equal(playbackPosition(1000, 60000, 0, 2000), 1000)
  assert.equal(playbackPosition(1000, 0, 1, 2000), 3000)
  assert.equal(playbackPosition(59000, 60000, 1, 2000), 60000)
  assert.equal(playbackPosition(1000, 60000, -1, 2000), 0)
  assert.equal(playbackPosition(1000, 60000, 1, -100), 1000)
})

test('direct control grammar scopes one action and refuses bulk changes', () => {
  assert.deepEqual(parseCommand('Delete note lunch'), {kind:'edit',target:'note',name:'lunch',remove:true})
  assert.equal(parseCommand('delete all quests'), null)
  assert.equal(parseCommand('delete list everything'), null)
  assert.equal(parseCommand('turn off compass').on, false)
  assert.equal(parseCommand('start video').action, 'video')
  assert.equal(parseCommand('stop recording').action, 'stop')
  assert.equal(parseCommand('find my phone').kind, 'finder')
  assert.equal(parseCommand('open utilities').name, 'utilities')
  assert.equal(parseCommand('walk to central station').mode, 'walking')
  assert.equal(parseCommand('add item lunch to quest trip'), null)
})

test('navigation preserves destination text and bounds local history', async () => {
  const {directionsUrl, remember, mph} = await import('../src/navigation.ts')
  const url = new URL(directionsUrl('Main & 4th', 'walking'))
  assert.equal(url.searchParams.get('destination'), 'Main & 4th')
  assert.equal(url.searchParams.get('travelmode'), 'walking')
  assert.deepEqual(remember(['home','work'], 'Work'), ['Work','home'])
  assert.equal(remember(Array.from({length:8},(_,i)=>String(i)), 'new').length, 8)
  assert.equal(mph(undefined), '--')
  assert.equal(mph(-1), '--')
  assert.equal(mph(10), '22')
})

test('STAT leaves the center clear and objectives stay distinct from perks', async () => {
  const { statPair } = await import('../src/statPanel.ts')
  for (const [left,right] of [['CHARACTER STATUS','LVL 123'],['DEVICES STATUS','LVL 123'],['PHONE 100%','XP  99/100'],['HP   100/100','XP  99/100'],['RAD  100/100','CAPS  123456'],['▶ TOGGLE','▼ CONDITION'],['QUESTS  123','DAILY  123/123']]) {
    const line = statPair(left,right)
    assert.ok(getTextWidth(left) < 204)
    assert.ok(getTextWidth(line.slice(0,-right.length)) >= 360)
    assert.ok(getTextWidth(line) <= 556)
  }
  assert.equal(parseCommand('open objectives').name, 'objectives')
  assert.equal(parseCommand('open perks').name, 'perks')
  assert.equal(parseCommand('delete perk scout'), null)
})

test('phone grants stay outside voice',()=>{
  assert.equal(parseCommand('open overseer'),null)
})

test('confidence cannot veto a parsed routine intent, but guards sensitive commands',async()=>{
  const {speechGuard}=await import('../src/voice.ts')
  for(const words of ['open inventory','add quest pack lunch','start a timer for five minutes','how many quests do I have','complete quest pack lunch','open objectives','stop video','compass on']){
    assert.equal(speechGuard(parseCommand(words),true),'',words)
  }
  for(const words of ['delete quest pack lunch','take photo','select','reset timer','find phone']){
    const cmd=parseCommand(words)
    assert.ok(speechGuard(cmd,true),words)
    assert.equal(speechGuard(cmd,false),'')
  }
})

import { playerName } from '../src/mediaBridge.ts'
import { calendarDirection } from '../src/hudHeader.ts'
test('calendar date edits move earlier on up and later on down', () => {
  assert.deepEqual(['up','down','select'].map(calendarDirection), [-1,1,0])
})
test('player labels preserve music variants and distinguish browser broadcasts', () => {
  assert.equal(playerName('com.google.android.youtube'), 'YouTube')
  assert.equal(playerName('com.google.android.apps.youtube.music'), 'YouTube Music')
  assert.equal(playerName('com.spotify.music'), 'Spotify')
  assert.equal(playerName('com.apple.android.music'), 'Apple Music')
  assert.equal(playerName('com.android.chrome'), 'RADIO BROADCAST')
  assert.equal(playerName('org.mozilla.firefox'), 'RADIO BROADCAST')
  assert.equal(playerName('local.player','Local\nPlayer'), 'Local Player')
  assert.equal(playerName('unknown'), 'MEDIA PLAYER')
})
test('MAP voice handles saved places, markers, nested pages and exit confidence', async () => {
  const { speechGuard } = await import('../src/voice.ts')
  assert.deepEqual(parseCommand('select favorite South Pier'),{kind:'place',group:'favorites',name:'south pier'})
  assert.deepEqual(parseCommand('add compass marker called Tent'),{kind:'pin',name:'Tent'})
  for (const [phrase,name] of [['map navigator','navigator'],['map markers','markers'],['holo clock','clock'],['inventory notes','notes'],['list','lists']])
    assert.deepEqual(parseCommand('open '+phrase),{kind:'section',name})
  for (const text of ['close app','exit Pip-Link','start navigation','stop route','preview directions','recalculate route']) {
    const cmd = parseCommand(text)
    assert.ok(cmd,text)
    assert.ok(speechGuard(cmd,true),text)
    assert.equal(speechGuard(cmd,false),'')
  }
  assert.equal(parseCommand('close app tomorrow'),null)
})

test('image work coalesces bursts into one latest pass without overlap', async () => {
  const { latestFrame } = await import('../src/frameQueue.ts')
  const seen = []
  let page = 0, depth = 0
  const errors = []
  const request = latestFrame(async () => {
    assert.equal(++depth,1)
    seen.push(page)
    await Promise.resolve()
    depth--
  }, error => errors.push(error))
  const first = request()
  for (let n=1;n<=100;n++) { page=n; void request() }
  await first
  assert.deepEqual(errors,[])
  assert.deepEqual(seen,[0,100])
})

test('legacy speech credentials stay with their original provider and removal survives reload',async()=>{
  const {migrateKeys}=await import('../src/console.ts')
  const keys=migrateKeys(undefined,'groq','old')
  assert.deepEqual(keys,{groq:'old'})
  keys.maps='roads'
  keys.openai='other'
  assert.deepEqual(migrateKeys(keys,'openai',''),keys)
  delete keys.groq
  assert.deepEqual(migrateKeys(keys,'groq',''),{openai:'other',maps:'roads'})
})

test('STAT cycles read-only views and G2 menus keep utilities and navigation distinct',async()=>{
  const {toggleStatus,sections,mapMenu,navMenu}=await import('../src/console.ts')
  assert.equal(toggleStatus('STATUS'),'CHARACTER STATUS')
  assert.equal(toggleStatus('CHARACTER STATUS'),'DEVICES STATUS')
  assert.equal(toggleStatus('DEVICES STATUS'),'CHARACTER STATUS')
  assert.equal(sections.at(-1),'UTILITIES')
  assert.ok(sections.includes('HOLO'))
  assert.deepEqual(mapMenu,['NAVIGATOR','MAP MARKERS'])
  assert.deepEqual(navMenu,['START / RECALCULATE','FAVORITES','RECENT','TURN DIAGRAM','STOP NAVIGATION','BACK TO MAP'])
})

test('navigation offers contextual RADIO only during guidance and always keeps a way back', async()=>{
  const {navigationMenu,navigationActions}=await import('../src/console.ts')
  assert.ok(!navigationMenu(false).includes('RADIO'))
  assert.ok(!navigationMenu(true).includes('RADIO'))
  assert.equal(navigationMenu(true)[1],'SEARCH RESULTS')
  assert.deepEqual(navigationActions(false,true),[['BACK','']])
  assert.deepEqual(navigationActions(true,false).map(a=>a[1]),['','play_pause','prev','next'])
  assert.deepEqual(navigationActions(true,true).slice(-2).map(a=>a[1]),['vol_down','vol_up'])
})

test('message confirmation binds the full review to a room, draft and intentional later tap',async()=>{
  const {canConfirm,draftId}=await import('../src/messages.ts')
  const r={id:draftId(),roomId:'a',text:'yes',lines:['a','b','c','d'],page:0,ready:700}
  assert.match(r.id,/^[0-9a-f]{32}$/)
  assert.notEqual(draftId(),r.id)
  assert.equal(canConfirm(undefined,'a','yes',800),false)
  assert.equal(canConfirm(r,'a','yes',800),false)
  r.page=3
  assert.equal(canConfirm(r,'a','yes',500),false)
  assert.equal(canConfirm(r,'b','yes',800),false)
  assert.equal(canConfirm(r,'a','changed',800),false)
  assert.equal(canConfirm(r,'a','yes',800),true)
})

test('message privacy, unread ordering and text normalization',async()=>{
  const {preview,clean,priority}=await import('../src/messages.ts')
  assert.equal(preview({messagePreview:'personal'},'PRIVATE'),'PRIVATE')
  assert.equal(preview({messagePreview:'personal'},'OFF'),'')
  assert.equal(preview({messagePreview:'personal'},'FULL'),'personal')
  assert.equal(clean('Hello\n\u202e world'),'Hello world')
  assert.ok(priority({unreadCount:1,timestamp:0},{unreadCount:0,timestamp:10})<0)
  assert.equal(parseCommand('open messages').tab,'MSG')
})

test('the inbox needs a foreground page and at least one open view', async () => {
  const {inboxVisible} = await import('../src/messages.ts')
  assert.equal(inboxVisible(false,false,false),false)
  assert.equal(inboxVisible(false,true,false),true)
  assert.equal(inboxVisible(false,false,true),true)
  assert.equal(inboxVisible(false,true,true),true)
  assert.equal(inboxVisible(true,true,true),false)
})
