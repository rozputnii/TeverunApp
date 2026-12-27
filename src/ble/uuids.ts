const BASE = '-0000-1000-8000-00805f9b34fb'
const short = (id: number) => `0000${id.toString(16).padStart(4, '0')}${BASE}`

export const ISSC_NOTIFY = '49535343-1e4d-4bd9-ba61-23c647249616'
export const ISSC_WRITE = '49535343-aca3-481c-91ec-d85e28a60318'
const ISSC_SERVICE = '49535343-fe7d-4ae5-8fa9-9fafd205e455'

/** Older units: Microchip RN487x data service. */
export const RN_NOTIFY = '0003cdd1-0000-1000-8000-00805f9b0131'
export const RN_WRITE = '0003cdd2-0000-1000-8000-00805f9b0131'
const RN_SERVICE = '0003cdd0-0000-1000-8000-00805f9b0131'

export const isIssc = (uuid: string) => uuid.startsWith('495353')
export const isGeneric = (uuid: string) => uuid.startsWith('0000ff')
export const isRn = (uuid: string) => uuid.startsWith('0003cdd0')

/**
 * Chrome shows a page only the services it asked for up front. The scooter may expose any 0xFFxx
 * service, so the whole range is requested; the rest is here to make a failed diagnosis useful.
 */
export const OPTIONAL_SERVICES: string[] = [
  ISSC_SERVICE,
  RN_SERVICE,
  // 0xFFFD belongs to FIDO keys and is on the Web Bluetooth blocklist.
  ...Array.from({ length: 256 }, (_, i) => 0xff00 + i).filter((id) => id !== 0xfffd).map(short),
  short(0x1800), // generic access
  short(0x180a), // device information
  short(0x180f), // battery
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e', // Nordic UART
]
