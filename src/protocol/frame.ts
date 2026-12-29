/** Every application frame is exactly 20 bytes: header, id, 17 payload bytes, CRC-8. */
export const FRAME_SIZE = 20
export const HEADER_IN = 0x55
export const HEADER_OUT = 0xaa
const SAMPLE_SIZE = 40

/** CRC-8/ATM: poly 0x07, init 0x00, MSB-first, no reflection, no final XOR. */
export function crc8(bytes: ArrayLike<number>, length = bytes.length): number {
  let crc = 0
  for (let i = 0; i < length; i++) {
    crc ^= bytes[i]!
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff
    }
  }
  return crc
}

export function isValidFrame(bytes: Uint8Array): boolean {
  return (
    bytes.length === FRAME_SIZE &&
    bytes[0] === HEADER_IN &&
    crc8(bytes, FRAME_SIZE - 1) === bytes[FRAME_SIZE - 1]
  )
}

/**
 * Fills in the CRC. Bytes that are left out stay 0xFF, as the greeting has them. In a settings frame FF may be stored
 * as a value instead of "no change", see docs/protocol.md.
 */
export function sealFrame(header: number, id: number, payload: Record<number, number>): Uint8Array {
  const frame = new Uint8Array(FRAME_SIZE).fill(0xff)
  frame[0] = header
  frame[1] = id
  for (const [index, value] of Object.entries(payload)) {
    const i = Number(index)
    if (i < 2 || i > 18) throw new RangeError(`payload index ${i} is outside 2..18`)
    frame[i] = value
  }
  frame[FRAME_SIZE - 1] = crc8(frame, FRAME_SIZE - 1)
  return frame
}

/** Greeting and keep-alive. The controller stops streaming if it is not repeated every ~6.5 s. */
export function handshakeFrame(): Uint8Array {
  return sealFrame(HEADER_OUT, 0x01, { 2: 0x10, 3: 0x00 })
}

/**
 * Cuts the notification stream into frames. A notification normally carries whole frames, but the
 * splitter also survives fragments and noise: it advances byte by byte until a frame checks out.
 */
export class FrameSplitter {
  private buffer: number[] = []
  /** Everything that arrived, valid or not: tells a silent scooter from one with another protocol. */
  received = 0
  /** Bytes thrown away while looking for a valid frame. */
  dropped = 0
  private noise: number[] = []

  push(chunk: Uint8Array): Uint8Array[] {
    this.received += chunk.length
    this.buffer.push(...chunk)
    const frames: Uint8Array[] = []
    let start = 0
    while (this.buffer.length - start >= FRAME_SIZE) {
      const candidate = Uint8Array.from(this.buffer.slice(start, start + FRAME_SIZE))
      if (isValidFrame(candidate)) {
        frames.push(candidate)
        start += FRAME_SIZE
      } else {
        if (this.noise.length < SAMPLE_SIZE) this.noise.push(this.buffer[start]!)
        start++
        this.dropped++
      }
    }
    this.buffer = this.buffer.slice(start)
    return frames
  }

  /** The first bytes that made no frame, including a reply too short to be one. */
  get unparsed(): number[] {
    return [...this.noise, ...this.buffer].slice(0, SAMPLE_SIZE)
  }

  reset() {
    this.buffer = []
    this.received = 0
    this.dropped = 0
    this.noise = []
  }
}

export function toHex(bytes: ArrayLike<number>): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ')
}

export function fromHex(hex: string): Uint8Array {
  return Uint8Array.from(hex.trim().split(/\s+/), (h) => parseInt(h, 16))
}
