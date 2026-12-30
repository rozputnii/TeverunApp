// Runs in the page before the app. Replaces navigator.bluetooth with a scooter that answers the
// greeting with a stream of frames, so the real transport code is exercised in a real browser.
;(() => {
  const SERVICE = '49535343-fe7d-4ae5-8fa9-9fafd205e455'
  const FOREIGN = '0000180a-0000-1000-8000-00805f9b34fb'

  const frame = (id, payload) => {
    const f = new Uint8Array(20)
    f.set([0x55, id, ...payload])
    let crc = 0
    for (let i = 0; i < 19; i++) {
      crc ^= f[i]
      for (let bit = 0; bit < 8; bit++) crc = crc & 0x80 ? ((crc << 1) ^ 7) & 0xff : (crc << 1) & 0xff
    }
    f[19] = crc
    return f
  }

  const gears = { 1: [15, 1, 0x21, 10, 12], 2: [25, 2, 0x22, 14, 16], 3: [40, 2, 0x23, 18, 20] }
  const bytes = (hex) => Uint8Array.from(hex.split(' '), (b) => parseInt(b, 16))
  const stream = () => {
    if (fake.report) {
      const { gears, versions, pack, drive, ride } = fake.report
      return [pack, gears[fake.gear], drive, ride, versions].map(bytes)
    }
    const [limit, front, rear, frontA, rearA] = gears[fake.gear]
    return [
      frame(0x42, [70, 82, 65, 77, 69]),
      frame(0x52, [2, 118, 2, 118, 39, 24, 87, 99, 58, 58, 59, 58, 0, 0, 0, 59, 58]),
      frame(0x71, [0, fake.gear, 8, 15, 90, 100, front, rear, limit, 65, frontA, rearA, 0, 60, 0, 16, 42]),
      frame(0x72, [0, 8, 0, 0, 0, 0, 0, 24, 0, 8, 0, 0, 0, 11, 184, 25, 0]),
      frame(0x73, [0, 0, 0, 0, 0, 34, 0, 1, 42]),
    ]
  }

  class Characteristic extends EventTarget {
    constructor(uuid, properties) {
      super()
      Object.assign(this, { uuid, properties })
    }
    async startNotifications() {
      return this
    }
    async writeValueWithResponse(bytes) {
      fake.written.push(Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(' '))
      fake.timer ??= setInterval(() => {
        for (const f of fake.mute ? [] : stream()) {
          notify.value = new DataView(f.buffer)
          notify.dispatchEvent(new Event('characteristicvaluechanged'))
        }
      }, 200)
    }
  }
  const notify = new Characteristic('49535343-1e4d-4bd9-ba61-23c647249616', { notify: true })
  const write = new Characteristic('49535343-aca3-481c-91ec-d85e28a60318', { write: true })

  const device = Object.assign(new EventTarget(), { name: 'T2FAKE0001' })
  const fake = {
    gear: 2,
    /** Frames recorded from a real scooter, sent instead of the invented ones. */
    report: null,
    /** How many times the list of devices was opened. */
    choosers: 0,
    foreign: false,
    mute: false,
    /** Message of the NotFoundError that requestDevice should fail with. */
    refusal: null,
    /** Every next attempt to connect fails, as with a scooter that is asleep. */
    asleep: false,
    allowed: [],
    written: [],
    timer: null,
    drop() {
      clearInterval(fake.timer)
      fake.timer = null
      device.gatt.connected = false
      device.dispatchEvent(new Event('gattserverdisconnected'))
    },
  }
  device.gatt = {
    connected: false,
    disconnect: fake.drop,
    connect: async () => {
      if (fake.asleep) throw new DOMException('Connection attempt failed.', 'NetworkError')
      device.gatt.connected = true
      return {
        // Like Chrome: a page sees only the services it has asked for in the list of devices.
        getPrimaryServices: async () =>
          [
            fake.foreign
              ? { uuid: FOREIGN, getCharacteristics: async () => [] }
              : { uuid: SERVICE, getCharacteristics: async () => [notify, write] },
          ].filter((service) => fake.allowed.includes(service.uuid)),
      }
    },
  }
  window.fakeScooter = fake
  const requestDevice = async (options) => {
    fake.choosers++
    fake.allowed = options.optionalServices ?? []
    if (fake.refusal) throw new DOMException(fake.refusal, 'NotFoundError')
    return device
  }
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice } })
})()
