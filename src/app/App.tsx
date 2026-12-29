import { useLayoutEffect, useState } from 'preact/hooks'
import { Diagnostics } from './Diagnostics'
import { Home } from './Home'
import { Settings } from './Settings'
import { Sign } from './Sign'
import { hasData, notice, phase } from './store'

type Tab = 'settings' | 'diagnostics'

export function App() {
  const [tab, setTab] = useState<Tab>('settings')
  const inside = phase.value === 'online' || phase.value === 'lost'
  // Every screen starts from its top. Otherwise the scroll position of the last one hides the main button.
  useLayoutEffect(() => scrollTo(0, 0), [inside, tab])
  return (
    <>
      <Sign />
      <main>
        {!inside && <Home />}
        {inside && tab === 'settings' && (hasData.value ? <Settings /> : <NoSettings open={() => setTab('diagnostics')} />)}
        {inside && tab === 'diagnostics' && <Diagnostics />}
      </main>
      {inside && (
        <nav aria-label="Розділи">
          <button aria-current={tab === 'settings' ? 'page' : undefined} onClick={() => setTab('settings')}>
            Налаштування
          </button>
          <button aria-current={tab === 'diagnostics' ? 'page' : undefined} onClick={() => setTab('diagnostics')}>
            Діагностика
          </button>
        </nav>
      )}
      <p class="notice" role="status">
        {notice.value}
      </p>
    </>
  )
}

function NoSettings({ open }: { open: () => void }) {
  return (
    <section>
      <h2>Налаштувань ще немає</h2>
      <p>Вони з'являться тут, щойно самокат надішле перші дані.</p>
      <button class="plain" onClick={open}>
        Подивитися, що приходить
      </button>
    </section>
  )
}
