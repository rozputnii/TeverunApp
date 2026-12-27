import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { handshakeFrame } from '../protocol/frame'
import { chooseScooter, openLink, pickChannel, type LinkEvents } from './link'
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
  const gatt = {
    connected: false,
    connect: vi.fn(async () => {
      gatt.connected = true
      return { getPrimaryServices: async () => [service] }
    }),
    disconnect: vi.fn(() => drop()),
  }
  const drop = () => {
    gatt.connected = false
    device.dispatchEvent(new Event('gattserverdisconnected'))
  }
  device.gatt = gatt
  return { device: device as unknown as BluetoothDevice, gatt, service, notify, write, drop }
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
    const { drop, write, seen, link } = await open()
    drop()
    link.close()
    await vi.advanceTimersByTimeAsync(20_000)
    expect(seen.onClosed).toHaveBeenCalledTimes(1)
    expect(write.written.length).toBe(1)
  })

  async function breakOff(prepare: (scooter: ReturnType<typeof fakeScooter>) => void) {
    const scooter = fakeScooter()
    const seen = events()
    prepare(scooter)
    const failure = openLink(scooter.device, seen).catch((error: unknown) => error)
    await vi.advanceTimersByTimeAsync(1500)
    return { ...scooter, seen, failure: await failure }
  }

  it('does not take a link lost during discovery for a wrong device', async () => {
    const { service, seen, gatt, failure } = await breakOff(({ service, drop }) => {
      service.getCharacteristics = async () => {
        drop()
        throw new DOMException('GATT Server is disconnected.', 'NetworkError')
      }
    })
    expect(failure).toMatchObject({ reason: 'dropped' })
    // What was found so far still goes to the report.
    expect(seen.onServices).toHaveBeenCalledWith([{ uuid: service.uuid, characteristics: [] }])
    expect(seen.onClosed).not.toHaveBeenCalled()
    // The device is shared with the next attempt, which must not be cut off.
    expect(gatt.disconnect).not.toHaveBeenCalled()
  })

  it('does not hand over a link lost during the greeting', async () => {
    const { write, failure } = await breakOff(({ write, drop }) => {
      write.writeValueWithResponse = async (bytes) => {
        write.written.push(bytes)
        drop()
      }
    })
    expect(failure).toMatchObject({ reason: 'dropped' })
    await vi.advanceTimersByTimeAsync(20_000)
    expect(write.written.length).toBe(1)
  })

  it('leaves the device alone when the connection itself fails', async () => {
    const { gatt, failure } = await breakOff(({ gatt }) => {
      gatt.connect.mockRejectedValue(new DOMException('Connection attempt failed.', 'NetworkError'))
    })
    expect(failure).toMatchObject({ reason: 'failed', message: 'Connection attempt failed.' })
    expect(gatt.disconnect).not.toHaveBeenCalled()
  })

  it('closes a connection it cannot use', async () => {
    const { gatt, failure } = await breakOff(({ service }) => {
      service.getCharacteristics = async () => []
    })
    expect(failure).toMatchObject({ reason: 'no-characteristics' })
    expect(gatt.disconnect).toHaveBeenCalledTimes(1)
  })
})

describe('chooseScooter', () => {
  afterEach(() => void vi.unstubAllGlobals())

  it.each([
    ['User cancelled the requestDevice() chooser.', 'cancelled'],
    ['Bluetooth adapter not available.', 'unavailable'],
  ])('reads "%s" as %s', async (message, reason) => {
    const requestDevice = async () => Promise.reject(new DOMException(message, 'NotFoundError'))
    vi.stubGlobal('navigator', { bluetooth: { requestDevice } })
    await expect(chooseScooter(false)).rejects.toMatchObject({ reason })
  })
})
