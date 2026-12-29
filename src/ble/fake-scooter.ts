import { fromHex } from '../protocol/frame'
import { ISSC_NOTIFY, ISSC_WRITE } from './uuids'

/** For tests only: the part of Web Bluetooth that the link uses. The app never imports this file. */

export const props = (...names: string[]) =>
  Object.fromEntries(names.map((n) => [n, true])) as unknown as BluetoothCharacteristicProperties

class FakeCharacteristic extends EventTarget {
  value?: DataView
  written: Uint8Array[] = []
  private connection = new AbortController()
  constructor(
    readonly uuid: string,
    readonly properties: BluetoothCharacteristicProperties,
    private readonly answer: () => Promise<void>,
  ) {
    super()
  }
  startNotifications = async () => {
    await this.answer()
    return this
  }
  writeValueWithResponse = async (bytes: Uint8Array) => {
    this.written.push(bytes.slice())
    await this.answer()
  }
  override addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
    super.addEventListener(type, listener, { signal: this.connection.signal })
  }
  /** Chrome hands out new objects on every connection, so nobody listens to the old ones any more. */
  forget() {
    this.connection.abort()
    this.connection = new AbortController()
  }
  emit(bytes: ArrayLike<number>) {
    this.value = new DataView(Uint8Array.from(bytes).buffer)
    this.dispatchEvent(new Event('characteristicvaluechanged'))
  }
}

/**
 * Like Chrome, it fails whatever was asked for when the connection ends, and there is one device object for all attempts.
 * `delay` gives the time of each answer in milliseconds; without it the answers come at once.
 */
export function fakeScooter({ name = 'T2TEST', delay = () => 0 }: { name?: string; delay?: () => number } = {}) {
  let session = 0
  const answer = async () => {
    const mine = session
    const ms = delay()
    if (ms) await new Promise((resolve) => setTimeout(resolve, ms))
    if (!gatt.connected || mine !== session) throw new DOMException('GATT Server is disconnected.', 'NetworkError')
  }
  const notify = new FakeCharacteristic(ISSC_NOTIFY, props('notify'), answer)
  const write = new FakeCharacteristic(ISSC_WRITE, props('write', 'writeWithoutResponse'), answer)
  const service = {
    uuid: '49535343-fe7d-4ae5-8fa9-9fafd205e455',
    getCharacteristics: async () => {
      await answer()
      return [notify, write]
    },
  }
  const gatt = {
    connected: false,
    connect: async (): Promise<{ getPrimaryServices: () => Promise<(typeof service)[]> }> => {
      const mine = session
      const ms = delay()
      if (ms) await new Promise((resolve) => setTimeout(resolve, ms))
      if (mine !== session) throw new DOMException('Connection attempt aborted.', 'AbortError')
      gatt.connected = true
      return {
        getPrimaryServices: async () => {
          await answer()
          return [service]
        },
      }
    },
    disconnect: () => drop(),
  }
  /** The link ends, whoever ended it. */
  const drop = () => {
    session++
    if (!gatt.connected) return
    gatt.connected = false
    notify.forget()
    device.dispatchEvent(new Event('gattserverdisconnected'))
  }
  const device = Object.assign(new EventTarget(), { name, gatt })
  /** Sends frames written as hex, each in a notification of its own, like the scooter does. */
  const say = (...frames: string[]) => {
    if (gatt.connected) for (const hex of frames) notify.emit(fromHex(hex))
  }
  return { device: device as unknown as BluetoothDevice, gatt, service, notify, write, drop, say }
}
