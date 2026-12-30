import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeScooter } from '../ble/fake-scooter'
import { OPTIONAL_SERVICES } from '../ble/uuids'
import { CHARGED_22 } from '../protocol/fixtures/blade-mini-ultra'
import { crc8, fromHex, handshakeFrame, toHex } from '../protocol/frame'
import { SILENCE_LIMIT_MS } from '../protocol/verdict'

const { gears, versions, pack, drive, ride } = CHARGED_22
/** What the owner's scooter sends with this gear on. */
const stream = (gear: number) => [pack, gears[gear]!, drive, ride, versions]
const GREETING = toHex(handshakeFrame())
/** The settling time of the link and a little more. */
const CONNECTING_MS = 1600

beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-12-29T16:13:00Z') }))
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** A freshly opened page: the store keeps its state in the module, so every page loads its own. */
async function openPage(scooter = fakeScooter()) {
  vi.resetModules()
  const requestDevice = vi.fn(async (_: RequestDeviceOptions) => scooter.device)
  const release = vi.fn(async () => undefined)
  const requestLock = vi.fn(async () => ({ release }))
  const writeText = vi.fn(async (_: string) => undefined)
  const page = Object.assign(new EventTarget(), { visibilityState: 'visible' })
  vi.stubGlobal('document', page)
  vi.stubGlobal('navigator', { bluetooth: { requestDevice }, wakeLock: { request: requestLock }, clipboard: { writeText } })
  const store = await import('./store')
  return { store, scooter, page, requestDevice, requestLock, release, writeText }
}

async function openConnected(scooter?: ReturnType<typeof fakeScooter>) {
  const app = await openPage(scooter)
  void app.store.connect()
  await vi.advanceTimersByTimeAsync(CONNECTING_MS)
  expect(app.store.phase.value).toBe('online')
  return app
}

describe('connecting', () => {
  it('goes through every stage and takes in what the scooter sends', async () => {
    const { store, scooter } = await openPage(fakeScooter({ delay: () => 50 }))
    const stages: [string, boolean][] = []
    store.phase.subscribe((phase) => void stages.push([phase, store.busy.peek()]))
    void store.connect()
    await vi.advanceTimersByTimeAsync(2 * CONNECTING_MS)
    expect(stages).toEqual([
      ['idle', false],
      ['choosing', true],
      ['connecting', true],
      ['discovering', true],
      ['greeting', true],
      ['online', false],
    ])
    expect(store.name.value).toBe('T2TEST')
    expect(store.services.value.map((s) => s.uuid)).toEqual([scooter.service.uuid])
    expect(store.verdict.value).toEqual({ kind: 'waiting' })

    for (const gear of [1, 2, 3]) scooter.say(...stream(gear))
    expect(store.scooter.value).toMatchObject({ activeGear: 3, gearFrames: gears, pack: { soc: 22 }, ride: { odometerKm: 133 } })
    expect(store.verdict.value).toEqual({ kind: 'ok' })
    expect(store.traffic.value).toEqual({ received: 300, dropped: 0 })
  })

  it('knows a browser without Bluetooth', async () => {
    const { store } = await openPage()
    expect(store.bluetoothSupported).toBe(true)
    vi.resetModules()
    vi.stubGlobal('navigator', {})
    expect((await import('./store')).bluetoothSupported).toBe(false)
  })

  it('offers scooters only, and every device when asked', async () => {
    const { store, requestDevice } = await openPage()
    void store.connect({ showAll: true })
    expect(requestDevice.mock.lastCall?.[0]).toEqual({ acceptAllDevices: true, optionalServices: OPTIONAL_SERVICES })
    void store.connect()
    expect(requestDevice.mock.lastCall?.[0]).toEqual({
      filters: [{ namePrefix: 'T' }, { namePrefix: 'XY' }, { namePrefix: 'BT04' }],
      optionalServices: OPTIONAL_SERVICES,
    })
  })

  it.each([
    ['closes the list', new DOMException('User cancelled the requestDevice() chooser.', 'NotFoundError'), undefined],
    ['has Bluetooth off', new DOMException('Bluetooth adapter not available.', 'NotFoundError'), 'unavailable'],
    ['meets an error nobody expected', new TypeError('Something else'), 'failed'],
  ])('returns to the start when the rider %s', async (_, refusal, reason) => {
    const { store, requestDevice } = await openPage()
    requestDevice.mockRejectedValue(refusal)
    await store.connect()
    expect(store.phase.value).toBe('idle')
    expect(store.error.value?.reason).toBe(reason)
  })

  it('clears the last error on the next attempt', async () => {
    const { store, requestDevice } = await openPage()
    requestDevice.mockRejectedValueOnce(new DOMException('Bluetooth adapter not available.', 'NotFoundError'))
    await store.connect()
    void store.connect()
    expect(store.error.value).toBeNull()
  })

  it('stops for good when the rider cancels, whatever was going on', async () => {
    for (let cancelAt = 0; cancelAt <= 4000; cancelAt += 100) {
      const { store, scooter } = await openPage(fakeScooter({ delay: () => 500 }))
      void store.connect()
      await vi.advanceTimersByTimeAsync(cancelAt)
      store.disconnect()
      const greetings = scooter.write.written.length
      await vi.advanceTimersByTimeAsync(30_000)
      const where = `cancelled after ${cancelAt} ms`
      expect(store.phase.value, where).toBe('idle')
      expect(store.error.value, where).toBeNull()
      expect(scooter.gatt.connected, where).toBe(false)
      expect(scooter.write.written.length, where).toBe(greetings)
      expect(vi.getTimerCount(), where).toBe(0)
    }
  })

  it('does not let a cancelled attempt disturb the next one', async () => {
    const { store, scooter } = await openPage(fakeScooter({ delay: () => 300 }))
    void store.connect()
    await vi.advanceTimersByTimeAsync(1000)
    store.disconnect()
    void store.connect()
    await vi.advanceTimersByTimeAsync(4000)
    expect(store.phase.value).toBe('online')
    expect(store.error.value).toBeNull()
    expect(scooter.gatt.connected).toBe(true)
  })
})

describe('the end of a connection', () => {
  it('keeps what was read when the scooter breaks off, and says so when nothing was', async () => {
    const read = await openConnected()
    read.scooter.say(...stream(1))
    read.scooter.drop()
    expect(read.store.phase.value).toBe('lost')
    expect(read.store.error.value).toBeNull()
    expect(read.store.scooter.value.gearFrames).toEqual({ 1: gears[1] })

    const empty = await openConnected()
    empty.scooter.drop()
    expect(empty.store.phase.value).toBe('idle')
    expect(empty.store.error.value?.reason).toBe('dropped')
  })

  it('does not call it an error when the rider disconnects', async () => {
    const read = await openConnected()
    read.scooter.say(...stream(1))
    read.store.disconnect()
    expect([read.store.phase.value, read.store.error.value, read.scooter.gatt.connected]).toEqual(['lost', null, false])

    const empty = await openConnected()
    empty.store.disconnect()
    expect([empty.store.phase.value, empty.store.error.value, empty.scooter.gatt.connected]).toEqual(['idle', null, false])
  })

  it('leaves no timer running', async () => {
    const { store, scooter } = await openConnected()
    scooter.say(...stream(1))
    store.disconnect()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('connects again without the list and forgets the old reading', async () => {
    const { store, scooter, requestDevice } = await openConnected()
    scooter.say(...stream(1), ...stream(2))
    scooter.drop()
    void store.connect({ again: true })
    await vi.advanceTimersByTimeAsync(CONNECTING_MS)
    expect(requestDevice).toHaveBeenCalledTimes(1)
    expect(store.phase.value).toBe('online')
    expect(store.hasData.value).toBe(false)
    expect(store.lastDataAt.value).toBeNull()
    scooter.say(...stream(3))
    expect(store.scooter.value.gearFrames).toEqual({ 3: gears[3] })
    expect(store.traffic.value.received).toBe(100)
  })

  /** Three gears read, and then the link is gone. */
  async function openLost(scooter = fakeScooter()) {
    const app = await openConnected(scooter)
    scooter.say(...stream(1), ...stream(2), ...stream(3))
    scooter.drop()
    const kept = { state: app.store.scooter.value, at: app.store.lastDataAt.value, traffic: app.store.traffic.value }
    const expectKept = () => {
      expect(app.store.phase.value).toBe('lost')
      expect({ state: app.store.scooter.value, at: app.store.lastDataAt.value, traffic: app.store.traffic.value }).toEqual(kept)
    }
    return { ...app, expectKept }
  }

  it('keeps the reading when connecting again fails', async () => {
    const { store, scooter, expectKept, writeText } = await openLost()
    const { connect } = scooter.gatt
    scooter.gatt.connect = async () => Promise.reject(new DOMException('Connection attempt failed.', 'NetworkError'))
    await store.connect({ again: true })
    expectKept()
    expect(store.error.value?.reason).toBe('failed')
    await store.copyReport()
    expect(writeText.mock.lastCall![0]).toContain('phase: lost\nverdict: ok\nerror: Connection attempt failed.\n')
    expect(writeText.mock.lastCall![0]).toContain('dropped bytes: 0 of 300\n')

    scooter.gatt.connect = connect
    void store.connect({ again: true })
    expect(store.error.value).toBeNull()
    await vi.advanceTimersByTimeAsync(100)
    scooter.drop()
    await vi.advanceTimersByTimeAsync(CONNECTING_MS)
    expectKept()
    expect(store.error.value?.reason).toBe('dropped')
    store.goHome()
    expect([store.phase.value, store.error.value, store.hasData.value]).toEqual(['idle', null, false])
  })

  it('keeps the reading on screen while connecting again, whenever the rider cancels', async () => {
    for (let cancelAt = 0; cancelAt <= 4000; cancelAt += 250) {
      let delay = 0
      const { store, expectKept } = await openLost(fakeScooter({ delay: () => delay }))
      delay = 100
      void store.connect({ again: true })
      await vi.advanceTimersByTimeAsync(cancelAt)
      if (store.phase.value === 'online') continue
      expect([store.inside.value, store.live.value]).toEqual([true, false])
      store.disconnect()
      expectKept()
      expect(store.error.value).toBeNull()
    }
  })

  it.each<[string, (app: Awaited<ReturnType<typeof openLost>>) => unknown, string | undefined]>([
    ['breaks at once', ({ scooter }) => scooter.drop(), 'dropped'],
    ['brings no settings before it breaks', ({ scooter }) => (scooter.say(pack, ride), scooter.drop()), 'dropped'],
    ['stays silent until the rider gives up', ({ store }) => store.disconnect(), undefined],
    ['brings only noise until the rider gives up', ({ store, scooter }) => (scooter.say('4F 4B 0D 0A'), store.disconnect()), undefined],
  ])('brings the last reading back when the new link %s', async (_, end, reason) => {
    const app = await openLost()
    void app.store.connect({ again: true })
    await vi.advanceTimersByTimeAsync(CONNECTING_MS)
    // Nothing old is shown as long as the new link is open.
    expect([app.store.phase.value, app.store.hasData.value]).toEqual(['online', false])
    end(app)
    app.expectKept()
    expect(app.store.error.value?.reason).toBe(reason)
    await app.store.copyReport()
    expect(app.writeText.mock.lastCall![0]).toContain('dropped bytes: 0 of 300\n')

    // Forgotten on the way to the start, and never mixed with a link that did bring settings.
    void app.store.connect({ again: true })
    await vi.advanceTimersByTimeAsync(CONNECTING_MS)
    app.scooter.say(...stream(2))
    app.scooter.drop()
    expect(app.store.scooter.value.gearFrames).toEqual({ 2: gears[2] })
    app.store.goHome()
    void app.store.connect()
    await vi.advanceTimersByTimeAsync(CONNECTING_MS)
    app.scooter.drop()
    expect([app.store.phase.value, app.store.hasData.value]).toEqual(['idle', false])
  })

  it('starts the new reading with the first bytes, even before connecting is finished', async () => {
    const { store, scooter } = await openLost()
    let answer = () => {}
    scooter.write.writeValueWithResponse = async () => new Promise<void>((resolve) => (answer = resolve))
    void store.connect({ again: true })
    await vi.advanceTimersByTimeAsync(CONNECTING_MS)
    expect(store.phase.value).toBe('greeting')
    scooter.say(...stream(2))
    expect(store.scooter.value.gearFrames).toEqual({ 2: gears[2] })
    answer()
    await vi.advanceTimersByTimeAsync(0)
    expect(store.phase.value).toBe('online')
    expect(store.scooter.value.gearFrames).toEqual({ 2: gears[2] })
    expect(store.traffic.value.received).toBe(100)
  })

  it('forgets everything on the way to the start, and asks for the scooter again from there', async () => {
    const { store, scooter, requestDevice } = await openConnected()
    scooter.say(...stream(1))
    scooter.drop()
    store.goHome()
    expect(store.phase.value).toBe('idle')
    expect(store.hasData.value).toBe(false)
    expect(store.services.value).toEqual([])
    void store.connect()
    expect(requestDevice).toHaveBeenCalledTimes(2)
  })

  it('remembers how the settings of a scooter were at first, but not for another one or the demo', async () => {
    const { store, scooter } = await openConnected()
    const first = () => Object.keys(store.scooter.value.first?.gears ?? {})
    const reconnect = async () => {
      if (scooter.gatt.connected) scooter.drop()
      void store.connect({ again: true })
      await vi.advanceTimersByTimeAsync(CONNECTING_MS)
    }
    scooter.say(...stream(1))
    await reconnect()
    expect(first()).toEqual(['1'])
    scooter.say(...stream(2))
    scooter.drop()
    store.goHome()
    expect([first(), store.hasData.value]).toEqual([['1', '2'], false])
    await reconnect()
    expect(first()).toEqual(['1', '2'])

    // The reading of the demo is invented, so neither may stand next to the other.
    store.disconnect()
    store.connectDemo()
    expect(store.scooter.value.first?.common).toEqual(store.scooter.value.common)
    store.disconnect()
    await reconnect()
    expect(first()).toEqual([])

    scooter.say(...stream(3))
    Object.assign(scooter.device, { name: 'T2OTHER' })
    await reconnect()
    expect(first()).toEqual([])
  })

  it('asks for the scooter when there is none to connect to again', async () => {
    const { store, requestDevice } = await openPage()
    void store.connect({ again: true })
    expect(requestDevice).toHaveBeenCalledTimes(1)
  })

  it('does not listen to the connection before', async () => {
    const { store, scooter } = await openConnected()
    scooter.say(...stream(1))
    // As if Chrome went on delivering to the listeners of the old connection.
    scooter.notify.forget = () => undefined
    scooter.drop()
    void store.connect({ again: true })
    await vi.advanceTimersByTimeAsync(CONNECTING_MS)
    scooter.say(...stream(2))
    expect(store.traffic.value.received).toBe(100)
    expect(store.scooter.value.frames['71']?.count).toBe(1)
  })
})

describe('the verdict over time', () => {
  const kind = (app: { store: typeof import('./store') }) => app.store.verdict.value.kind

  it('waits, then calls the scooter silent', async () => {
    const app = await openConnected()
    await vi.advanceTimersByTimeAsync(SILENCE_LIMIT_MS - 1000)
    expect(kind(app)).toBe('waiting')
    await vi.advanceTimersByTimeAsync(1000)
    expect(kind(app)).toBe('silent')
  })

  it('notices a stream that stopped, and one that goes on', async () => {
    const app = await openConnected()
    app.scooter.say(...stream(1))
    await vi.advanceTimersByTimeAsync(SILENCE_LIMIT_MS + 1000)
    expect(kind(app)).toBe('stalled')
    app.scooter.say(...stream(1))
    expect(kind(app)).toBe('ok')
  })

  it('goes back to what was read when a stopped stream is disconnected', async () => {
    const app = await openConnected()
    app.scooter.say(...stream(1))
    await vi.advanceTimersByTimeAsync(SILENCE_LIMIT_MS + 1000)
    expect(kind(app)).toBe('stalled')
    app.store.disconnect()
    expect(kind(app)).toBe('ok')
  })

  it('stays as it was after a disconnect, however long ago', async () => {
    const app = await openConnected()
    app.scooter.say(...stream(1))
    app.store.disconnect()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(kind(app)).toBe('ok')
  })

  it('no longer waits for frames once the link is gone', async () => {
    const app = await openConnected()
    app.scooter.say(gears[1]!)
    expect(kind(app)).toBe('waiting')
    app.scooter.drop()
    expect(app.store.verdict.value).toEqual({ kind: 'incomplete', missing: ['52', '72'] })
  })
})

describe('live numbers', () => {
  it('come from a scooter that is connected and talking', async () => {
    const { store, scooter } = await openConnected()
    scooter.say(...stream(1))
    expect([store.inside.value, store.live.value]).toEqual([true, true])
    await vi.advanceTimersByTimeAsync(SILENCE_LIMIT_MS + 1000)
    expect([store.inside.value, store.live.value]).toEqual([true, false])
    scooter.say(...stream(1))
    expect(store.live.value).toBe(true)
    scooter.drop()
    expect([store.inside.value, store.live.value]).toEqual([true, false])
    store.goHome()
    expect([store.inside.value, store.live.value]).toEqual([false, false])
  })
})

describe('settings that no longer come', () => {
  it.each([
    ['nothing at all', []],
    ['only noise', ['4F 4B 0D 0A 4F 4B 0D 0A 4F 4B 0D 0A']],
    ['every frame but the settings', [pack, drive, ride, versions]],
  ])('are not live when the scooter sends %s', async (_, sent) => {
    const { store, scooter } = await openConnected()
    scooter.say(...stream(1))
    const read = store.settingsTime.value
    for (let second = 1; second <= 300; second++) {
      await vi.advanceTimersByTimeAsync(1000)
      scooter.say(...sent)
      // The clock of the app ticks once a second, so the limit itself may fall on either side.
      if (second * 1000 !== SILENCE_LIMIT_MS) expect(store.live.value, `after ${second} s`).toBe(second * 1000 < SILENCE_LIMIT_MS)
    }
    expect(store.settingsTime.value).toBe(read)
    scooter.say(gears[1]!)
    expect(store.live.value).toBe(true)
  })
})

describe('the backup', () => {
  it('carries the time of the reading, not of the tap', async () => {
    const { store, scooter, page } = await openConnected()
    scooter.say(...stream(1))
    const read = new Date()
    scooter.drop()
    await vi.advanceTimersByTimeAsync(3 * 3600_000)
    const anchor = { href: '', download: '', click: vi.fn() }
    Object.assign(page, { createElement: () => anchor })
    const createObjectURL = vi.spyOn(URL, 'createObjectURL')
    store.saveBackup()
    const blob = createObjectURL.mock.lastCall![0] as Blob
    expect(JSON.parse(await blob.text()).createdAt).toBe(read.toISOString())
    expect(anchor.download).toBe('blade-2026-12-29-16-13.teverun.json')
    expect(anchor.click).toHaveBeenCalledTimes(1)
  })
})

describe('the screen', () => {
  it('stays on while connected', async () => {
    const { store, page, requestLock, release } = await openConnected()
    expect(requestLock.mock.calls).toEqual([['screen']])
    // Chrome takes the lock away while the page is hidden, and gives it only to a visible one.
    page.visibilityState = 'hidden'
    page.dispatchEvent(new Event('visibilitychange'))
    expect(requestLock).toHaveBeenCalledTimes(1)
    page.visibilityState = 'visible'
    page.dispatchEvent(new Event('visibilitychange'))
    expect(requestLock).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(0)
    store.disconnect()
    expect(release).toHaveBeenCalledTimes(1)
    page.dispatchEvent(new Event('visibilitychange'))
    expect(requestLock).toHaveBeenCalledTimes(2)
  })

  it('may go dark when the lock comes after the end', async () => {
    const { store, requestLock, release, scooter } = await openPage()
    let grant = (_: { release: typeof release }) => {}
    requestLock.mockReturnValue(new Promise((resolve) => (grant = resolve)))
    void store.connect()
    await vi.advanceTimersByTimeAsync(CONNECTING_MS)
    scooter.drop()
    grant({ release })
    await vi.advanceTimersByTimeAsync(0)
    expect(release).toHaveBeenCalledTimes(1)
  })

  it('does without a lock when Chrome refuses it or has none', async () => {
    const refused = await openPage()
    refused.requestLock.mockRejectedValue(new DOMException('Battery is low.', 'NotAllowedError'))
    void refused.store.connect()
    await vi.advanceTimersByTimeAsync(CONNECTING_MS)
    expect(refused.store.phase.value).toBe('online')

    const old = await openPage()
    vi.stubGlobal('navigator', { bluetooth: { requestDevice: old.requestDevice } })
    void old.store.connect()
    await vi.advanceTimersByTimeAsync(CONNECTING_MS)
    expect(old.store.phase.value).toBe('online')
  })
})

describe('the report', () => {
  it('goes to the clipboard and says so for a while', async () => {
    const { store, scooter, writeText } = await openConnected()
    scooter.say(...stream(1))
    const read = new Date()
    await vi.advanceTimersByTimeAsync(5000)
    await store.copyReport()
    const report = writeText.mock.lastCall![0]
    expect(report).toContain('phase: online\nverdict: ok\n')
    expect(report).toContain(`last data: ${read.toISOString().slice(0, 19)}Z`)
    expect(report).toContain(`52 x1  ${pack}`)
    expect(store.notice.value).toBe('Звіт скопійовано')
    // Copied once more, it stays for the full time again.
    await vi.advanceTimersByTimeAsync(3000)
    await store.copyReport()
    await vi.advanceTimersByTimeAsync(3000)
    expect(store.notice.value).toBe('Звіт скопійовано')
    await vi.advanceTimersByTimeAsync(1000)
    expect(store.notice.value).toBeNull()
  })

  it('names the reason of a connection that failed', async () => {
    const { store, scooter, writeText } = await openConnected()
    scooter.drop()
    await store.copyReport()
    expect(writeText.mock.lastCall![0]).toContain("phase: idle\nverdict: silent\nerror: Самокат розірвав з'єднання\nlast data: none\n")
  })

  it('shows what came before a short connection broke, even if it made no sense', async () => {
    const { store, scooter, writeText } = await openConnected()
    scooter.say('4F 4B 0D 0A')
    scooter.drop()
    await store.copyReport()
    expect(writeText.mock.lastCall![0]).toContain('verdict: garbled\n')
    // Bytes that make no frame are not a reading.
    expect(writeText.mock.lastCall![0]).toContain('last data: none\n')
    expect(writeText.mock.lastCall![0]).toContain('unparsed: 4F 4B 0D 0A\n')
  })

  it('admits it when Chrome does not allow copying', async () => {
    const { store, writeText } = await openConnected()
    writeText.mockRejectedValue(new DOMException('Not allowed', 'NotAllowedError'))
    await store.copyReport()
    expect(store.notice.value).toBe('Браузер не дав скопіювати звіт')
  })
})

describe('the demo', () => {
  it('shows all gears in a few seconds and ends completely', async () => {
    const { store, scooter } = await openPage()
    store.connectDemo()
    expect([store.phase.value, store.demo.value, store.verdict.value.kind]).toEqual(['online', true, 'ok'])
    await vi.advanceTimersByTimeAsync(9000)
    expect(Object.keys(store.scooter.value.gears)).toEqual(['1', '2', '3'])
    store.disconnect()
    expect(store.phase.value).toBe('lost')
    expect(vi.getTimerCount()).toBe(0)
    store.goHome()
    expect([store.phase.value, store.demo.value]).toEqual(['idle', false])
    expect(scooter.write.written).toEqual([])
  })
})

/** The same numbers in every run, so that a failure can be repeated. */
function dice(seed: number) {
  return () => {
    seed = (seed * 48271) % 0x7fffffff
    return seed / 0x7fffffff
  }
}

describe('any order of taps and breakdowns', () => {
  it.each([1, 2, 3, 4])('never leaves the scooter connected or the screen wrong (run %i)', async (run) => {
    const random = dice(run * 1009)
    const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)]!
    const { store, scooter } = await openPage(fakeScooter({ delay: () => pick([0, 0, 40, 400, 2500]) }))
    /** Counts connections, and the scooter sends the number as its odometer: old data on screen gives itself away. */
    let connection = 0
    const connect = scooter.gatt.connect
    scooter.gatt.connect = async () => {
      if (random() < 0.15) throw new DOMException('Connection attempt failed.', 'NetworkError')
      const server = await connect()
      connection++
      return server
    }
    const odometer = () => {
      const f = fromHex(ride)
      f.set([0, connection >> 8, connection & 0xff], 8)
      f[19] = crc8(f, 19)
      return toHex(f)
    }
    const talk = () => scooter.say(...stream(pick([1, 2, 3])).slice(0, -2), odometer())
    /** Only what the screen offers at that moment, and what can happen by itself. */
    const possible = (): [string, () => unknown][] => {
      const nature: [string, () => unknown][] = [
        ['drop', scooter.drop],
        ['talk', talk],
        ['talk', talk],
        ['wait', () => undefined],
      ]
      switch (store.phase.value) {
        case 'idle':
          return [...nature, ['connect', () => store.connect()], ['connect', () => store.connect()], ['demo', store.connectDemo]]
        case 'choosing':
          return nature
        case 'lost':
          return [...nature, ['home', store.goHome], ...(store.demo.value ? [] : [['again', () => store.connect({ again: true })] as [string, () => unknown]])]
        default:
          return [...nature, ['disconnect', store.disconnect]]
      }
    }

    const trail: string[] = []
    const seen = new Set<string>()
    for (let step = 0; step < 1500; step++) {
      const [name, act] = pick(possible())
      trail.push(name)
      void act()
      await vi.advanceTimersByTimeAsync(pick([0, 0, 100, 1500, 7000, 12_000]))
      const { phase, demo, hasData, error, scooter: state } = store
      const where = `${trail.slice(-8).join(', ')} → ${phase.value}`
      seen.add(phase.value)
      if (phase.value === 'idle' || phase.value === 'lost' || demo.value) expect(scooter.gatt.connected, where).toBe(false)
      if (phase.value === 'online' && !demo.value) expect(scooter.gatt.connected, where).toBe(true)
      if (phase.value === 'lost') expect(hasData.value, where).toBe(true)
      if (phase.value === 'idle') expect(hasData.value, where).toBe(false)
      if (phase.value !== 'idle' && phase.value !== 'lost') expect(error.value, where).toBeNull()
      if (state.value.ride && !demo.value) {
        // Only without a link may the numbers be those of an earlier one.
        if (phase.value === 'online') expect(state.value.ride.odometerKm, where).toBe(connection)
        else expect(state.value.ride.odometerKm, where).toBeLessThanOrEqual(connection)
      }
    }
    expect([...seen].sort()).toEqual(['connecting', 'discovering', 'greeting', 'idle', 'lost', 'online'])
    expect(new Set(scooter.write.written.map(toHex))).toEqual(new Set([GREETING]))

    if (!['idle', 'lost'].includes(store.phase.value)) store.disconnect()
    await vi.advanceTimersByTimeAsync(10_000)
    expect(vi.getTimerCount()).toBe(0)
    expect(scooter.gatt.connected).toBe(false)
  })
})
