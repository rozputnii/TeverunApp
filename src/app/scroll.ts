/** Lets the rider see which way the page went, unless they asked for less motion. */
const glide = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth')

export const toTop = () => scrollTo({ top: 0, behavior: glide() })

/** For links inside a page. The address stays as it is, so the back button of the phone skips them. */
export function toPart(event: MouseEvent) {
  event.preventDefault()
  const part = document.querySelector<HTMLElement>((event.currentTarget as HTMLAnchorElement).hash)
  part?.scrollIntoView({ behavior: glide() })
  part?.focus({ preventScroll: true })
}
