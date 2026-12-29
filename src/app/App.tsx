import { useLayoutEffect } from 'preact/hooks'
import { Diagnostics } from './Diagnostics'
import { Display, Slip, slipped } from './Display'
import { Failure, Home } from './Home'
import { Settings } from './Settings'
import { Sign } from './Sign'
import { error, hasData, notice, phase, tab, type Tab } from './store'

export function App() {
  const inside = phase.value === 'online' || phase.value === 'lost'
  const screen = inside || tab.value === 'display' ? tab.value : 'home'
  // Every screen starts from its top. Otherwise the scroll position of the last one hides the main button, and an alert
  // comes without a word when the rider has scrolled down in the meantime.
  useLayoutEffect(() => scrollTo(0, 0), [screen, error.value, slipped.value])

  const link = (to: Tab, label: string, current = screen === to) => (
    <button aria-current={current ? 'page' : undefined} onClick={() => (tab.value = to)}>
      {label}
    </button>
  )
  return (
    <>
      <Sign />
      <main>
        {inside ? <Slip /> : <Failure />}
        {screen === 'home' && <Home />}
        {screen === 'settings' && (hasData.value ? <Settings /> : <NoSettings />)}
        {screen === 'diagnostics' && <Diagnostics />}
        {screen === 'display' && <Display />}
      </main>
      <nav aria-label="Розділи">
        {!inside && link('settings', 'Підключення', screen === 'home')}
        {inside && link('settings', 'Налаштування')}
        {inside && link('diagnostics', 'Діагностика')}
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
      <button class="plain" onClick={() => (tab.value = 'diagnostics')}>
        Подивитися, що приходить
      </button>
    </section>
  )
}
