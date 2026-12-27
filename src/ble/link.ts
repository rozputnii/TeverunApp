import { handshakeFrame } from '../protocol/frame'
import { isGeneric, isIssc, isRn, ISSC_NOTIFY, ISSC_WRITE, OPTIONAL_SERVICES, RN_NOTIFY, RN_WRITE } from './uuids'

export interface ServiceInfo {
  uuid: string
  characteristics: { uuid: string; properties: string[] }[]
}

export interface LinkEvents {
  onStage(stage: 'choosing' | 'connecting' | 'discovering' | 'greeting'): void
  onServices(services: ServiceInfo[]): void
  onData(chunk: Uint8Array): void
  onClosed(): void
}

/**
 * A connection to a scooter. On purpose there is no way to send arbitrary bytes through it: until
 * reading is proven on a real scooter, the only thing the app transmits is the keep-alive greeting.
 */
export interface Link {
  readonly name: string
  close(): void
}

export class LinkError extends Error {
  constructor(
    readonly reason: 'cancelled' | 'unavailable' | 'no-service' | 'no-characteristics' | 'dropped' | 'failed',
    message: string,
  ) {
    super(message)
  }
}

const HANDSHAKE_EVERY_MS = 6500
/** Some Android stacks lose the first notifications if discovery starts right away. */
const SETTLE_MS = 1500

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function chooseScooter(showAll: boolean): Promise<BluetoothDevice> {
  try {
    return await navigator.bluetooth.requestDevice(
      showAll
        ? { acceptAllDevices: true, optionalServices: OPTIONAL_SERVICES }
        : {
            filters: [{ namePrefix: 'T' }, { namePrefix: 'XY' }, { namePrefix: 'BT04' }],
            optionalServices: OPTIONAL_SERVICES,
          },
    )
  } catch (error) {
    // Chrome uses NotFoundError both for a closed chooser and for Bluetooth that is off or not
    // permitted. Only the first is the rider's own choice; the message is the only difference.
    if (error instanceof DOMException && error.name === 'NotFoundError') {
      throw /cancel/i.test(error.message)
        ? new LinkError('cancelled', 'Самокат не вибрано')
        : new LinkError('unavailable', error.message)
    }
    throw new LinkError('failed', describe(error))
  }
}

/**
 * Connects, finds the channel and starts greeting. A link that breaks on the way is an error of this
 * call; `onClosed` is only for a link that was handed over.
 */
export async function openLink(device: BluetoothDevice, events: LinkEvents): Promise<Link> {
  const gatt = device.gatt
  if (!gatt) throw new LinkError('failed', 'Пристрій не підтримує GATT')

  let timer: ReturnType<typeof setInterval> | undefined
  let connected = false
  let closed = false
  let handedOver = false
  const finish = () => {
    if (closed) return
    closed = true
    clearInterval(timer)
    device.removeEventListener('gattserverdisconnected', finish)
    if (handedOver) events.onClosed()
  }
  const assertAlive = () => {
    if (closed || !gatt.connected) throw new LinkError('dropped', "Самокат розірвав з'єднання")
  }

  try {
    events.onStage('connecting')
    const server = await gatt.connect()
    connected = true
    device.addEventListener('gattserverdisconnected', finish)
    await sleep(SETTLE_MS)
    assertAlive()

    events.onStage('discovering')
    const services = await server.getPrimaryServices().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'NotFoundError') return []
      throw error
    })
    const found: { info: ServiceInfo; chars: BluetoothRemoteGATTCharacteristic[] }[] = []
    for (const service of services) {
      const chars = await service.getCharacteristics().catch(() => [])
      found.push({
        info: { uuid: service.uuid, characteristics: chars.map((c) => ({ uuid: c.uuid, properties: listProperties(c) })) },
        chars,
      })
    }
    events.onServices(found.map((f) => f.info))
    // A link lost halfway leaves services without characteristics, which looks like a wrong device.
    assertAlive()

    const channel = pickChannel(found.map((f) => ({ uuid: f.info.uuid, chars: f.chars })))
    channel.notify.addEventListener('characteristicvaluechanged', () => {
      const value = channel.notify.value
      if (value) events.onData(new Uint8Array(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength)))
    })
    await channel.notify.startNotifications()

    events.onStage('greeting')
    const greet = async () => {
      const frame = handshakeFrame() as Uint8Array<ArrayBuffer>
      if (channel.write.properties.write) await channel.write.writeValueWithResponse(frame)
      else await channel.write.writeValueWithoutResponse(frame)
    }
    await greet()
    assertAlive()
    // A missed keep-alive is not fatal: the next one follows, and a dead link reports itself.
    timer = setInterval(() => void greet().catch(() => undefined), HANDSHAKE_EVERY_MS)
    handedOver = true

    return {
      name: device.name ?? '',
      close() {
        gatt.disconnect()
        finish()
      },
    }
  } catch (error) {
    // The device object is shared between attempts, so only a link that this call still holds is
    // closed: anything more could cut a newer one.
    const dropped = connected && (closed || !gatt.connected)
    finish()
    if (connected && !dropped) gatt.disconnect()
    if (error instanceof LinkError) throw error
    throw new LinkError(dropped ? 'dropped' : 'failed', describe(error))
  }
}

interface Candidate<C> {
  uuid: string
  chars: C[]
}

/** Finds the telemetry pair: ISSC first, then a generic 0xFFxx service, then the older RN487x one. */
export function pickChannel<C extends Pick<BluetoothRemoteGATTCharacteristic, 'uuid' | 'properties'>>(
  services: Candidate<C>[],
): { notify: C; write: C } {
  const byUuid = (s: Candidate<C>, notify: string, write: string) => ({
    notify: s.chars.find((c) => c.uuid === notify),
    write: s.chars.find((c) => c.uuid === write),
  })
  const byProperty = (s: Candidate<C>) => ({
    notify: s.chars.find((c) => c.properties.notify),
    write: s.chars.find((c) => c.properties.write || c.properties.writeWithoutResponse),
  })
  const pairs = [
    ...services.filter((s) => isIssc(s.uuid)).map((s) => byUuid(s, ISSC_NOTIFY, ISSC_WRITE)),
    ...services.filter((s) => isGeneric(s.uuid)).map(byProperty),
    ...services.filter((s) => isRn(s.uuid)).map((s) => byUuid(s, RN_NOTIFY, RN_WRITE)),
  ]
  if (pairs.length === 0) throw new LinkError('no-service', 'Знайомого сервісу Teverun на пристрої немає')
  for (const { notify, write } of pairs) if (notify && write) return { notify, write }
  throw new LinkError('no-characteristics', 'Сервіс є, але каналів для читання й привітання в ньому немає')
}

const PROPERTY_NAMES = ['read', 'write', 'writeWithoutResponse', 'notify', 'indicate'] as const

function listProperties(c: BluetoothRemoteGATTCharacteristic): string[] {
  return PROPERTY_NAMES.filter((name) => c.properties[name])
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
