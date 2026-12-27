import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { handshakeFrame } from '../protocol/frame'
import { openLink, pickChannel, type LinkEvents } from './link'
import { ISSC_NOTIFY, ISSC_WRITE, OPTIONAL_SERVICES } from './uuids'

const props = (...names: string[]) =>
  Object.fromEntries(names.map((n) => [n, true])) as unknown as BluetoothCharacteristicProperties
const char = (uuid: string, ...names: string[]) => ({ uuid, properties: props(...names) })

describe('pickChannel', () => {
  it('prefers the ISSC pair', () => {
    const picked = pickChannel([
      { uuid: '0000fff0-0000-1000-8000-00805f9b34fb', chars: [char('a', 'notify'), char('b', 'write')] },
      { uuid: '49535343-fe7d-4ae5-8fa9-9fafd205e455', chars: [char(ISSC_WRITE, 'write'), char(ISSC_NOTIFY, 'notify')] },
    ])
    expect([picked.notify.uuid, picked.write.uuid]).toEqual([ISSC_NOTIFY, ISSC_WRITE])
  })

  it('goes by properties on a generic service, whatever the order', () => {
    const picked = pickChannel([
      { uuid: '0000ffe0-0000-1000-8000-00805f9b34fb', chars: [char('w', 'writeWithoutResponse'), char('n', 'notify')] },
    ])
    expect([picked.notify.uuid, picked.write.uuid]).toEqual(['n', 'w'])
  })

  it('tells a foreign device from a scooter with different channels', () => {
    expect(() => pickChannel([])).toThrow(expect.objectContaining({ reason: 'no-service' }))
    expect(() => pickChannel([{ uuid: '0000ffe0-0000-1000-8000-00805f9b34fb', chars: [] }])).toThrow(
      expect.objectContaining({ reason: 'no-characteristics' }),
    )
  })
})

it('asks for lower-case unique services and leaves the blocklisted one out', () => {
  expect(new Set(OPTIONAL_SERVICES).size).toBe(OPTIONAL_SERVICES.length)
  expect(OPTIONAL_SERVICES.every((uuid) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(uuid))).toBe(true)
  expect(OPTIONAL_SERVICES).not.toContain('0000fffd-0000-1000-8000-00805f9b34fb')
})

class FakeCharacteristic extends EventTarget {
  value?: DataView
  written: Uint8Array[] = []
  constructor(
    readonly uuid: string,
    readonly properties: BluetoothCharacteristicProperties,
  ) {
    super()
  }
  startNotifications = async () => this
  writeValueWithResponse = async (bytes: Uint8Array) => void this.written.push(bytes.slice())
  emit(bytes: number[]) {
    this.value = new DataView(Uint8Array.from(bytes).buffer)
    this.dispatchEvent(new Event('characteristicvaluechanged'))
  }
}

function fakeScooter() {
  const notify = new FakeCharacteristic(ISSC_NOTIFY, props('notify'))
  const write = new FakeCharacteristic(ISSC_WRITE, props('write', 'writeWithoutResponse'))
  const service = { uuid: '49535343-fe7d-4ae5-8fa9-9fafd205e455', getCharacteristics: async () => [notify, write] }
  const device = new EventTarget() as EventTarget & { name: string; gatt: unknown }
  device.name = 'T2TEST'
  device.gatt = {
    connect: async () => ({ getPrimaryServices: async () => [service] }),
    disconnect: vi.fn(() => device.dispatchEvent(new Event('gattserverdisconnected'))),
  }
  return { device: device as unknown as BluetoothDevice, notify, write }
}

describe('openLink', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  const events = () =>
    ({ onStage: vi.fn(), onServices: vi.fn(), onData: vi.fn(), onClosed: vi.fn() }) satisfies LinkEvents

  async function open() {
    const scooter = fakeScooter()
    const seen = events()
    const opening = openLink(scooter.device, seen)
    await vi.advanceTimersByTimeAsync(1500)
    return { ...scooter, seen, link: await opening }
  }

  it('delivers notifications', async () => {
    const { notify, seen } = await open()
    notify.emit([1, 2, 3])
    expect(seen.onData).toHaveBeenCalledWith(Uint8Array.from([1, 2, 3]))
  })

  it('never sends the scooter anything but the greeting', async () => {
    const { write, link } = await open()
    await vi.advanceTimersByTimeAsync(60_000)
    link.close()
    expect(write.written.length).toBe(10)
    for (const bytes of write.written) expect(bytes).toEqual(handshakeFrame())
  })

  it('stops greeting and reports once when the link drops', async () => {
    const { device, write, seen, link } = await open()
    device.dispatchEvent(new Event('gattserverdisconnected'))
    link.close()
    await vi.advanceTimersByTimeAsync(20_000)
    expect(seen.onClosed).toHaveBeenCalledTimes(1)
    expect(write.written.length).toBe(1)
  })
})
