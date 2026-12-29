import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { handshakeFrame } from '../protocol/frame'
import { fakeScooter, props } from './fake-scooter'
import { chooseScooter, openLink, pickChannel, type LinkEvents } from './link'
import { ISSC_NOTIFY, ISSC_WRITE, OPTIONAL_SERVICES, RN_NOTIFY, RN_WRITE } from './uuids'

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
    const chars = [char('w', 'writeWithoutResponse'), char('n', 'notify')]
    for (const order of [chars, chars.toReversed()]) {
      const picked = pickChannel([{ uuid: '0000ffe0-0000-1000-8000-00805f9b34fb', chars: order }])
      expect([picked.notify.uuid, picked.write.uuid]).toEqual(['n', 'w'])
    }
  })

  it('finds the pair of an older module', () => {
    const picked = pickChannel([
      { uuid: '0000180a-0000-1000-8000-00805f9b34fb', chars: [char('a', 'notify', 'write')] },
      { uuid: '0003cdd0-0000-1000-8000-00805f9b0131', chars: [char(RN_WRITE, 'write'), char(RN_NOTIFY, 'notify')] },
    ])
    expect([picked.notify.uuid, picked.write.uuid]).toEqual([RN_NOTIFY, RN_WRITE])
  })

  it('tells a foreign device from a scooter with different channels', () => {
    expect(() => pickChannel([])).toThrow(expect.objectContaining({ reason: 'no-service' }))
    expect(() => pickChannel([{ uuid: '0000180a-0000-1000-8000-00805f9b34fb', chars: [char('a', 'notify', 'write')] }])).toThrow(
      expect.objectContaining({ reason: 'no-service' }),
    )
    for (const chars of [[], [char('n', 'notify')], [char('w', 'write')]]) {
      expect(() => pickChannel([{ uuid: '0000ffe0-0000-1000-8000-00805f9b34fb', chars }])).toThrow(
        expect.objectContaining({ reason: 'no-characteristics' }),
      )
    }
  })
})

it('asks for lower-case unique services and leaves the blocklisted one out', () => {
  expect(new Set(OPTIONAL_SERVICES).size).toBe(OPTIONAL_SERVICES.length)
  expect(OPTIONAL_SERVICES.every((uuid) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(uuid))).toBe(true)
  expect(OPTIONAL_SERVICES).not.toContain('0000fffd-0000-1000-8000-00805f9b34fb')
})

describe('openLink', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  const events = () =>
    ({ onStage: vi.fn(), onServices: vi.fn(), onData: vi.fn(), onClosed: vi.fn() }) satisfies LinkEvents

  async function open(prepare: (scooter: ReturnType<typeof fakeScooter>) => void = () => undefined) {
    const scooter = fakeScooter()
    const seen = events()
    prepare(scooter)
    const opening = openLink(scooter.device, seen)
    await vi.advanceTimersByTimeAsync(1500)
    return { ...scooter, seen, link: await opening }
  }

  it('delivers notifications', async () => {
    const { notify, seen } = await open()
    notify.emit([1, 2, 3])
    expect(seen.onData).toHaveBeenCalledWith(Uint8Array.from([1, 2, 3]))
    // The value may be a window into a bigger buffer.
    notify.value = new DataView(Uint8Array.from([9, 9, 4, 5, 9]).buffer, 2, 2)
    notify.dispatchEvent(new Event('characteristicvaluechanged'))
    expect(seen.onData).toHaveBeenLastCalledWith(Uint8Array.from([4, 5]))
  })

  it('tells the name, the stages and what the scooter offers', async () => {
    const { link, seen, service } = await open()
    expect(link.name).toBe('T2TEST')
    expect(seen.onStage.mock.calls.flat()).toEqual(['connecting', 'discovering', 'greeting'])
    expect(seen.onServices).toHaveBeenCalledWith([
      {
        uuid: service.uuid,
        characteristics: [
          { uuid: ISSC_NOTIFY, properties: ['notify'] },
          { uuid: ISSC_WRITE, properties: ['write', 'writeWithoutResponse'] },
        ],
      },
    ])
  })

  it('greets without a confirmation when the channel has none', async () => {
    const writeValueWithoutResponse = vi.fn(async (_: Uint8Array) => undefined)
    const { write } = await open(({ service, notify, write }) => {
      const oneWay = { uuid: ISSC_WRITE, properties: props('writeWithoutResponse'), writeValueWithoutResponse }
      service.getCharacteristics = async () => [notify, oneWay as unknown as typeof write]
    })
    expect(writeValueWithoutResponse.mock.calls).toEqual([[handshakeFrame()]])
    expect(write.written).toEqual([])
  })

  it('goes on after a greeting that failed', async () => {
    const { write, seen } = await open()
    const { writeValueWithResponse } = write
    write.writeValueWithResponse = async () => Promise.reject(new DOMException('GATT operation failed.', 'NetworkError'))
    await vi.advanceTimersByTimeAsync(6500)
    write.writeValueWithResponse = writeValueWithResponse
    await vi.advanceTimersByTimeAsync(6500)
    expect(write.written.length).toBe(2)
    expect(seen.onClosed).not.toHaveBeenCalled()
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
    vi.spyOn(scooter.gatt, 'disconnect')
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

  it('takes a device without any known service for a wrong one, not for a broken link', async () => {
    const none = await breakOff(({ gatt }) => {
      const nothing = async () => Promise.reject(new DOMException('No Services found in device.', 'NotFoundError'))
      gatt.connect = async () => {
        gatt.connected = true
        return { getPrimaryServices: nothing }
      }
    })
    expect(none.failure).toMatchObject({ reason: 'no-service' })
    expect(none.seen.onServices).toHaveBeenCalledWith([])

    const broken = await breakOff(({ gatt }) => {
      const refused = async () => Promise.reject(new DOMException('GATT operation failed.', 'NetworkError'))
      gatt.connect = async () => {
        gatt.connected = true
        return { getPrimaryServices: refused }
      }
    })
    expect(broken.failure).toMatchObject({ reason: 'failed', message: 'GATT operation failed.' })
    expect(broken.gatt.connected).toBe(false)
  })

  it('refuses a device without GATT', async () => {
    const device = new EventTarget() as BluetoothDevice
    await expect(openLink(device, events())).rejects.toMatchObject({ reason: 'failed' })
  })

  it('leaves the device alone when the connection itself fails', async () => {
    const { gatt, failure } = await breakOff(({ gatt }) => {
      gatt.connect = async () => Promise.reject(new DOMException('Connection attempt failed.', 'NetworkError'))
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
    ['User cancelled the requestDevice() chooser.', 'NotFoundError', 'cancelled'],
    ['Bluetooth adapter not available.', 'NotFoundError', 'unavailable'],
    ['Must be handling a user gesture to show a permission request.', 'SecurityError', 'failed'],
  ])('reads "%s" (%s) as %s', async (message, name, reason) => {
    const requestDevice = async () => Promise.reject(new DOMException(message, name))
    vi.stubGlobal('navigator', { bluetooth: { requestDevice } })
    await expect(chooseScooter(false)).rejects.toMatchObject({ reason })
  })
})
