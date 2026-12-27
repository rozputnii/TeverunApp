import { crc8, FRAME_SIZE, HEADER_IN } from '../protocol/frame'
import type { Link, LinkEvents } from './link'
import { ISSC_NOTIFY, ISSC_WRITE } from './uuids'

function incoming(id: number, payload: number[]): Uint8Array {
  const frame = new Uint8Array(FRAME_SIZE)
  frame.set([HEADER_IN, id, ...payload])
  frame[FRAME_SIZE - 1] = crc8(frame, FRAME_SIZE - 1)
  return frame
}

/** Invented but plausible numbers for a 60 V dual-motor scooter: [limit, front start, EABS + rear start, front A, rear A]. */
const GEARS: Record<number, [number, number, number, number, number]> = {
  1: [15, 1, 0x21, 10, 12],
  2: [25, 2, 0x22, 14, 16],
  3: [35, 2, 0x23, 18, 20],
  4: [45, 3, 0x33, 22, 24],
  5: [60, 4, 0x34, 25, 28],
}

export function demoFrames(gear: number): Uint8Array[] {
  const [limit, front, rear, frontA, rearA] = GEARS[gear]!
  return [
    incoming(0x43, [2, 5, 1, 0xff, 1, 2, 0]),
    incoming(0x52, [2, 118, 2, 118, 39, 24, 87, 99, 58, 58, 59, 58, 0, 0, 0, 59, 58]),
    incoming(0x53, [1, 1, 0, 1, 1, 0, 0, 27, 0, 27, 0, 14, 16, 15, 80, 15, 71]),
    incoming(0x54, []),
    incoming(0x71, [0, gear, 0b0000_1000, 15, 90, 100, front, rear, limit, 65, frontA, rearA, 0, 60, 0, 0b0001_0000, 0b0010_1010]),
    incoming(0x72, [0, 0b1000, 0, 0, 0, 0, 0, 24, 0, 0b1000, 0, 0, 0, 0x0b, 0xb8, 25, 0]),
    incoming(0x73, [0, 0, 0, 0, 0, 34, 0, 1, 42, 0, 0]),
  ]
}

/** A pretend scooter that "switches gears" every few seconds, so the app can be tried at home. */
export function openDemoLink(events: LinkEvents): Link {
  let gear = 1
  events.onServices([
    {
      uuid: '49535343-fe7d-4ae5-8fa9-9fafd205e455',
      characteristics: [
        { uuid: ISSC_NOTIFY, properties: ['notify'] },
        { uuid: ISSC_WRITE, properties: ['write', 'writeWithoutResponse'] },
      ],
    },
  ])
  const send = () => demoFrames(gear).forEach((frame) => events.onData(frame))
  send()
  const stream = setInterval(send, 500)
  const shift = setInterval(() => (gear = gear === 5 ? 1 : gear + 1), 3000)
  return {
    name: 'T2-DEMO',
    close() {
      clearInterval(stream)
      clearInterval(shift)
      events.onClosed()
    },
  }
}
