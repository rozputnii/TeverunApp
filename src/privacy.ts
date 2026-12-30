/** The first three characters tell the platform; the rest is the scooter's unique number. */
export function maskName(name: string): string {
  return name.length > 3 ? `${name.slice(0, 3)}…` : name || 'без імені'
}

/** 41 carries the battery serial and 42 the frame number: they identify the owner's scooter. */
const PRIVATE_FRAMES = new Set(['41', '42'])
/** Decoded frames, known to hold numbers only. */
const TELEMETRY_FRAMES = new Set(['43', '52', '53', '54', '71', '72', '73'])

const HIDDEN = '··'
/** Four letters, digits or separators in a row, written as hex: may be a piece of a serial. */
const TEXT = /(?:(?:2[0DEF]|3[0-9A]|4[1-9A-F]|5[0-9AF]|6[1-9A-F]|7[0-9A])(?: |$)){4,}/g
/** Any byte of a private frame. One that was cut short does not end where the next one starts, so each byte looks back. */
const PRIVATE_BYTE = /(?<=55 4[12](?: [0-9A-F]{2}){0,17} )[0-9A-F]{2}/g

/** Hides what looks like text, because an undocumented frame may carry a serial too. */
export function maskText(hex: string): string {
  return hex.replace(TEXT, (run) => run.replace(/[0-9A-F]{2}/g, HIDDEN))
}

/** Bytes that made no valid frame. A damaged frame with a serial is still a frame with a serial. */
export function maskUnparsed(hex: string): string {
  return maskText(hex.replace(PRIVATE_BYTE, HIDDEN))
}

/** A frame that is safe to show on a screenshot and to paste in public. */
export function maskFrame(id: string, hex: string): string {
  if (TELEMETRY_FRAMES.has(id)) return hex
  if (PRIVATE_FRAMES.has(id)) return hex.slice(0, 6) + hex.slice(6).replace(/[0-9A-F]{2}/g, HIDDEN)
  return hex.slice(0, 6) + maskText(hex.slice(6))
}
