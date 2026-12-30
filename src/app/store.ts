import { batch, computed, signal } from '@preact/signals'
import { backupFileName, makeBackup } from '../backup'
import { openDemoLink } from '../ble/demo'
import { chooseScooter, LinkError, openLink, type Link, type LinkEvents, type ServiceInfo } from '../ble/link'
import { FrameSplitter } from '../protocol/frame'
import { applyFrame, emptyState, type ScooterState } from '../protocol/state'
import { judge, SILENCE_LIMIT_MS } from '../protocol/verdict'
import { makeReport } from '../report'

export type Tab = 'settings' | 'diagnostics' | 'display'
export type Phase = 'idle' | 'choosing' | 'connecting' | 'discovering' | 'greeting' | 'online' | 'lost'

export const phase = signal<Phase>('idle')
/** Without a scooter only `display` has something to show; the others then stand for the start screen. */
export const tab = signal<Tab>('settings')
export const scooter = signal<ScooterState>(emptyState)
export const services = signal<ServiceInfo[]>([])
export const error = signal<LinkError | null>(null)
export const name = signal('')
export const demo = signal(false)
export const lastDataAt = signal<Date | null>(null)
/** When the settings last came. They have a frame of their own, which may stop while the others go on. */
const settingsAt = signal<Date | null>(null)
export const notice = signal<string | null>(null)

/** Bytes received, and those of them that made no valid frame. */
export const traffic = signal({ received: 0, dropped: 0 })
const startedAt = signal(0)
/** Ticks once a second while online, and stands still afterwards. */
const now = signal(0)

export const verdict = computed(() => {
  const online = phase.value === 'online'
  return judge(scooter.value, {
    // Without a connection there is nothing left to wait for.
    connectedMs: online ? now.value - startedAt.value : Infinity,
    // After a disconnect the silence is expected, so the verdict goes back to what was read.
    quietMs: online ? now.value - (lastDataAt.value?.getTime() ?? startedAt.value) : 0,
    ...traffic.value,
  })
})
export const hasData = computed(() => scooter.value.common !== null)
export const busy = computed(() => ['choosing', 'connecting', 'discovering', 'greeting'].includes(phase.value))
const clockTime = (at: Date | null) => at?.toLocaleTimeString('uk', { hour: '2-digit', minute: '2-digit' })
/** The time of the last data and of the settings on screen, for the rider. */
export const dataTime = computed(() => clockTime(lastDataAt.value))
export const settingsTime = computed(() => clockTime(settingsAt.value))
/**
 * The settings on screen are the scooter's own at this moment, and not what it said before it went silent or away. Told by
 * their age and not by the verdict, which has other things to complain about as well.
 */
export const live = computed(
  () => phase.value === 'online' && settingsAt.value !== null && now.value - settingsAt.value.getTime() < SILENCE_LIMIT_MS,
)
/** There is a scooter to show: one that is connected, or the reading of one that was. */
export const inside = computed(() => phase.value === 'online' || phase.value === 'lost' || (busy.value && hasData.value))
export const bluetoothSupported = typeof navigator !== 'undefined' && 'bluetooth' in navigator

const splitter = new FrameSplitter()
let link: Link | null = null
let device: BluetoothDevice | null = null
let clock: ReturnType<typeof setInterval> | undefined
let wakeLock: WakeLockSentinel | null = null
/** Bumped on every attempt, so late events of an abandoned connection are ignored. */
let attempt = 0

/** No reading at all, except for what the settings were at first: they may change while the link is down. */
const forgotten = (all = false): ScooterState => ({ ...emptyState, first: all ? null : scooter.value.first })

/** The reading before this link, in case the link ends without bringing one of its own. */
let before: { scooter: ScooterState; lastDataAt: Date | null; settingsAt: Date | null; traffic: typeof traffic.value } | null = null

/**
 * Starts an attempt. `keep` is for connecting again: the last reading stays on screen until the link is open, and comes back
 * if the link brings no settings. The scooter may be asleep or out of reach, and going through all gears again is work.
 */
function begin({ isDemo = false, keep = false } = {}): LinkEvents & { onReady(): void } {
  const mine = ++attempt
  const current = () => mine === attempt
  let kept = keep && hasData.value
  before = null
  const startOver = () => {
    if (kept) before = { scooter: scooter.value, lastDataAt: lastDataAt.value, settingsAt: settingsAt.value, traffic: traffic.value }
    kept = false
    splitter.reset()
    batch(() => {
      scooter.value = forgotten(isDemo)
      lastDataAt.value = settingsAt.value = null
      startedAt.value = now.value = 0
      traffic.value = { received: 0, dropped: 0 }
    })
  }
  batch(() => {
    error.value = null
    demo.value = isDemo
    if (kept) return
    services.value = []
    startOver()
  })
  return {
    onReady() {
      if (current() && kept) startOver()
    },
    onStage(stage) {
      if (current()) phase.value = stage
    },
    onServices(found) {
      if (current()) services.value = found
    },
    onData(chunk) {
      if (!current()) return
      if (kept) startOver()
      const frames = splitter.push(chunk)
      batch(() => {
        traffic.value = { received: splitter.received, dropped: splitter.dropped }
        if (frames.length === 0) return
        scooter.value = frames.reduce(applyFrame, scooter.value)
        lastDataAt.value = new Date()
        if (frames.some((frame) => frame[1] === 0x71)) settingsAt.value = lastDataAt.value
      })
    },
    onClosed() {
      if (!current()) return
      stopClock()
      const dropped = link !== null
      link = null
      batch(() => {
        // With data from this link the headline says it all; otherwise it would end without a word.
        const failed = dropped && !hasData.value
        phase.value = ended()
        if (failed) error.value = new LinkError('dropped', "Самокат розірвав з'єднання")
      })
    },
  }
}

/** Where the end of a connection or of an attempt leads: a reading stays on screen, this one or else the one before. */
function ended(): Phase {
  if (!hasData.value && before) {
    scooter.value = before.scooter
    lastDataAt.value = before.lastDataAt
    settingsAt.value = before.settingsAt
    traffic.value = before.traffic
  }
  before = null
  return hasData.value ? 'lost' : 'idle'
}

function startClock() {
  startedAt.value = now.value = Date.now()
  clearInterval(clock)
  clock = setInterval(() => (now.value = Date.now()), 1000)
  void keepScreenOn()
}

function stopClock() {
  clearInterval(clock)
  void wakeLock?.release().catch(() => undefined)
  wakeLock = null
}

/** Chrome freezes a page behind a dark screen and the scooter then stops talking. */
async function keepScreenOn() {
  try {
    const lock = (await navigator.wakeLock?.request('screen')) ?? null
    if (phase.value === 'online') wakeLock = lock
    else void lock?.release()
  } catch {
    wakeLock = null
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && phase.value === 'online') void keepScreenOn()
  })
}

export async function connect(options: { showAll?: boolean; again?: boolean } = {}) {
  const events = begin({ keep: options.again })
  const mine = attempt
  try {
    if (!options.again || !device) {
      phase.value = 'choosing'
      device = await chooseScooter(options.showAll ?? false)
    }
    const found = device.name ?? ''
    if (found !== name.value) scooter.value = forgotten(true)
    name.value = found
    const opened = await openLink(device, events)
    if (mine !== attempt) return opened.close()
    link = opened
    events.onReady()
    phase.value = 'online'
    startClock()
  } catch (cause) {
    if (mine !== attempt) return
    const failure = cause instanceof LinkError ? cause : new LinkError('failed', String(cause))
    batch(() => {
      phase.value = ended()
      error.value = failure.reason === 'cancelled' ? null : failure
    })
  }
}

export function connectDemo() {
  const events = begin({ isDemo: true })
  link = openDemoLink(events)
  name.value = link.name
  phase.value = 'online'
  startClock()
}

export function disconnect() {
  if (link) {
    // Forgotten first: a link that closes while still held here was dropped by the scooter.
    const ending = link
    link = null
    return ending.close()
  }
  attempt++
  device?.gatt?.disconnect()
  batch(() => (phase.value = ended()))
}

export function goHome() {
  attempt++
  batch(() => {
    phase.value = 'idle'
    error.value = null
    tab.value = 'settings'
    scooter.value = forgotten()
    services.value = []
    demo.value = false
  })
}

let noticeTimer: ReturnType<typeof setTimeout> | undefined
function say(text: string) {
  notice.value = text
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => (notice.value = null), 4000)
}

export function saveBackup() {
  // A file made after the link was lost holds what was read before that, so it carries that time.
  const now = lastDataAt.value ?? new Date()
  const json = JSON.stringify(makeBackup(scooter.value, name.value, now), null, 2)
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = backupFileName(now)
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  say('Бекап передано в завантаження')
}

export async function copyReport() {
  const report = makeReport({
    name: name.value,
    services: services.value,
    state: scooter.value,
    verdict: verdict.value,
    phase: phase.value,
    lastDataAt: lastDataAt.value,
    ...traffic.value,
    unparsed: splitter.unparsed,
    error: error.value?.message ?? null,
    appVersion: __APP_VERSION__,
  })
  try {
    await navigator.clipboard.writeText(report)
    say('Звіт скопійовано')
  } catch {
    say('Браузер не дав скопіювати звіт')
  }
}
