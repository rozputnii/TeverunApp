import type { Verdict } from '../protocol/verdict'
import { bluetoothSupported, busy, connect, demo, disconnect, goHome, lastDataAt, phase, verdict } from './store'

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
    case 'partial':
      return 'Підключено, невідомий лише режим моторів'
    case 'ok':
      return 'Підключено, протокол підходить'
  }
}

function status(): string {
  const p = phase.value
  if (p === 'idle') return bluetoothSupported ? 'Не підключено' : 'Цей браузер не вміє Bluetooth'
  if (p === 'online') return headline(verdict.value)
  if (p === 'lost') {
    const at = lastDataAt.value?.toLocaleTimeString('uk', { hour: '2-digit', minute: '2-digit' })
    return at ? `Від'єднано, дані станом на ${at}` : "Від'єднано"
  }
  return PROGRESS[p]
}

/** The panel is drawn like a road direction sign: blue, with a white line inside the edge. */
export function Sign() {
  const p = phase.value
  return (
    <header class="sign">
      <h1>Blade Mini Ultra</h1>
      <p role="status">{status()}</p>
      {demo.value && p !== 'idle' && <p class="demo">Демо: це вигаданий самокат</p>}
      <div class="sign-actions">
        {p === 'idle' && bluetoothSupported && <button onClick={() => connect()}>Підключити самокат</button>}
        {busy.value && p !== 'choosing' && <button onClick={disconnect}>Скасувати</button>}
        {p === 'online' && <button onClick={disconnect}>Від'єднати</button>}
        {p === 'lost' && !demo.value && <button onClick={() => connect({ again: true })}>Підключити знову</button>}
        {p === 'lost' && (
          <button class="quiet" onClick={goHome}>
            На початок
          </button>
        )}
      </div>
    </header>
  )
}
