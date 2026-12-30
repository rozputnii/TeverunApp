/** What the link to the scooter is like. Each state has its own shape, so that the colour is never the only sign. */
export type LinkState = 'idle' | 'busy' | 'ok' | 'wrong' | 'lost'

/** The ring is the link: empty, being drawn, filled, and a clock when only old numbers are left. Trouble is a triangle. */
export function Icon({ of }: { of: LinkState | 'careful' }) {
  return (
    <svg class={`icon ${of}`} viewBox="0 0 24 24" aria-hidden="true">
      {of === 'idle' && <circle cx="12" cy="12" r="9" />}
      {of === 'busy' && <path d="M12 3a9 9 0 1 1-9 9" />}
      {of === 'ok' && <path class="solid" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21z" />}
      {of === 'ok' && <path class="cut" d="m7.2 12.5 3.3 3.3 6.3-7" />}
      {(of === 'wrong' || of === 'careful') && <path class="solid" d="M12 3 22 20.5H2z" />}
      {(of === 'wrong' || of === 'careful') && <path class="cut" d="M12 9.5v5M12 17.8v0" />}
      {of === 'lost' && <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5v5l3.2 1.9" />}
    </svg>
  )
}

const ARROWS = { up: 'M12 20V5m-6.5 6L12 4.5l6.5 6.5', down: 'M12 4v15m-6.5-6 6.5 6.5 6.5-6.5', right: 'M4 12h15m-6-6.5 6.5 6.5-6.5 6.5' }

export function Arrow({ to }: { to: keyof typeof ARROWS }) {
  return (
    <svg class="icon arrow" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ARROWS[to]} />
    </svg>
  )
}
