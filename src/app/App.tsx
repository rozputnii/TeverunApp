import { useEffect, useLayoutEffect } from 'preact/hooks'
import { Diagnostics } from './Diagnostics'
import { Display } from './Display'
import { Header, Start } from './Header'
import { Failure, Home } from './Home'
import { Settings } from './Settings'
import { toTop } from './scroll'
import { error, hasData, inside, notice, phase, tab, type Tab } from './store'

/** Every tab is a step back for the phone's back button. Without that it would leave the site, connection and reading included. */
function openTab(to: Tab) {
  history.pushState(to, '')
  tab.value = to
}

export function App() {
  const screen = inside.value || tab.value === 'display' ? tab.value : 'home'
  // Every screen starts from its top. Otherwise the scroll position of the last one hides the main button, and a failed
  // attempt ends without a word when the rider has scrolled down in the meantime.
  useLayoutEffect(() => scrollTo(0, 0), [screen, error.value])
  useEffect(() => {
    history.scrollRestoration = 'manual'
    history.replaceState(tab.peek(), '')
    const back = ({ state }: PopStateEvent) => {
      // Without a scooter its tabs are hidden, and the next connection should not open on one of them.
      tab.value = state === 'display' || inside.peek() ? (state ?? 'settings') : 'settings'
    }
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  }, [])

  const link = (to: Tab, label: string, current = screen === to) => (
    <button aria-current={current ? 'page' : undefined} onClick={() => (current ? toTop() : openTab(to))}>
      {label}
    </button>
  )
  return (
    <>
      <Header cover={screen === 'home'} />
      <main>
        <Start cover={screen === 'home'} />
        {phase.value !== 'online' && <Failure />}
        {screen === 'home' && <Home />}
        {screen === 'settings' && (hasData.value ? <Settings /> : <NoSettings />)}
        {screen === 'diagnostics' && <Diagnostics />}
        {screen === 'display' && <Display />}
      </main>
      <nav aria-label="Розділи">
        {!inside.value && link('settings', 'Підключення', screen === 'home')}
        {inside.value && link('settings', 'Налаштування')}
        {inside.value && link('diagnostics', 'Діагностика')}
        {link('display', 'Дисплей')}
      </nav>
      <p class="notice" role="status">
        {notice.value}
      </p>
    </>
  )
}

function NoSettings() {
  return (
    <section>
      <h2>Налаштувань ще немає</h2>
      <p>Вони з'являться тут, щойно самокат надішле перші дані.</p>
      <button onClick={() => openTab('diagnostics')}>Подивитися, що приходить</button>
    </section>
  )
}
