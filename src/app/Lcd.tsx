/** The segments of a digit, 10 wide and 18 high: `a` is the top, the others follow clockwise, `g` is the middle. */
const SEGMENTS: Record<string, string> = {
  a: 'M2 1h6',
  b: 'M9 2v6',
  c: 'M9 10v6',
  d: 'M2 17h6',
  e: 'M1 10v6',
  f: 'M1 2v6',
  g: 'M2 9h6',
}
const GLYPHS: Record<string, string> = {
  0: 'abcdef',
  1: 'bc',
  2: 'abdeg',
  3: 'abcdg',
  4: 'bcfg',
  5: 'acdfg',
  6: 'acdefg',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
  A: 'abcefg',
  C: 'adef',
  E: 'adefg',
  F: 'aefg',
  H: 'bcefg',
  L: 'def',
  P: 'abefg',
}

function Digits({ text, class: className }: { text: string; class?: string }) {
  // A dot takes no place of its own, it stands in the gap after its digit.
  const cells = text.match(/\w\.?/g) ?? []
  return (
    <svg class={className} viewBox={`-1 -1 ${cells.length * 14 - 2} 20`}>
      {cells.map(([char, dot], i) => (
        <path
          key={i}
          transform={`translate(${i * 14})`}
          d={[...GLYPHS[char!]!].map((s) => SEGMENTS[s]).join('') + (dot ? 'M12 17h0' : '')}
        />
      ))}
    </svg>
  )
}

/** A piece of the scooter's display: a big line and, in the menu, the value under it. */
export function Lcd({ big, small, blinking }: { big: string; small?: string; blinking?: boolean }) {
  return (
    <span class="lcd" role="img" aria-label={small === undefined ? big : `${big}: ${small}`}>
      <Digits text={big} />
      {small !== undefined && <Digits text={small} class={blinking ? 'small blinking' : 'small'} />}
    </span>
  )
}
