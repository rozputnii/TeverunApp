import type { Verdict } from '../protocol/verdict'
import { Icon, type LinkState } from './Icon'
import { bluetoothSupported, busy, connect, dataTime, demo, disconnect, goHome, inside, phase, verdict } from './store'

const PROGRESS = {
  choosing: 'Вибери самокат у списку',
  connecting: 'Підключаємось',
  discovering: 'Шукаємо сервіс Teverun',
  greeting: 'Вітаємось із самокатом',
} as const

function headline(v: Verdict): string {
  switch (v.kind) {
    case 'waiting':
      return 'Підключено, слухаємо дані'
    case 'silent':
      return 'Підключено, але самокат мовчить'
    case 'garbled':
      return 'Дані йдуть, але в іншому форматі'
    case 'stalled':
      return 'Підключено, але дані зупинилися'
    case 'incomplete':
      return 'Дані йдуть, але не всі'
    case 'suspicious':
      return 'Дані йдуть, але числа дивні'
    case 'ok':
      return 'Підключено, протокол підходить'
  }
}

function status(): string {
  const p = phase.value
  if (p === 'idle') return bluetoothSupported ? 'Не підключено' : 'Цей браузер не вміє Bluetooth'
  if (p === 'online') return headline(verdict.value)
  if (p === 'lost') return dataTime.value ? `Від'єднано, дані станом на ${dataTime.value}` : "Від'єднано"
  return PROGRESS[p]
}

/** How a verdict looks: fine, still listening, or something is wrong. */
export const verdictState = (v: Verdict): LinkState => (v.kind === 'ok' ? 'ok' : v.kind === 'waiting' ? 'busy' : 'wrong')

function linkState(): LinkState {
  const p = phase.value
  if (p === 'idle' || p === 'lost') return p
  return p === 'online' ? verdictState(verdict.value) : 'busy'
}

const builtAt = new Date(__BUILT_AT__).toLocaleString('uk', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

/**
 * One line about the link, always in sight. It holds only the buttons that end something. Those that start something are in
 * `Start` below it, so a second tap on "connect again" can never land on "cancel".
 */
export function Header({ cover }: { cover: boolean }) {
  const p = phase.value
  const state = linkState()
  // "Connected, but the scooter is silent": the news first, the rest under it.
  const [news, ...rest] = status().split(/(?<=,) /)
  return (
    <header class={`bar ${state}`}>
      {!cover && <h1 class="unseen">Blade Mini Ultra</h1>}
      <Icon of={state} />
      <p role="status">
        <b>{news}</b> {rest.length > 0 && <span>{rest.join(' ')}</span>}
      </p>
      {busy.value && p !== 'choosing' && <button onClick={disconnect}>Скасувати</button>}
      {p === 'online' && <button onClick={disconnect}>Від'єднати</button>}
    </header>
  )
}

/** The way to a scooter. On the start screen it is the cover of the app, elsewhere only its buttons. */
export function Start({ cover }: { cover: boolean }) {
  const p = phase.value
  if (p === 'online' && !demo.value) return null
  return (
    <div class={cover ? 'start cover' : 'start'}>
      {cover && <h1>Blade Mini Ultra</h1>}
      {cover && <p>Версія від {builtAt}</p>}
      {demo.value && p !== 'idle' && (
        <p class="heed">
          <Icon of="careful" />
          Демо: це вигаданий самокат
        </p>
      )}
      {!inside.value && bluetoothSupported && (
        <button class="primary" disabled={busy.value} onClick={() => connect()}>
          Підключити самокат
        </button>
      )}
      {/* While connecting again the reading stays, and so do these, only out of use. */}
      {inside.value && p !== 'online' && (
        <div class="pair">
          {!demo.value && (
            <button class="primary" disabled={busy.value} onClick={() => connect({ again: true })}>
              Підключити знову
            </button>
          )}
          <button disabled={busy.value} onClick={goHome}>
            На початок
          </button>
        </div>
      )}
    </div>
  )
}
