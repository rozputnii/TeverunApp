import { Arrow, Icon } from './Icon'
import { bluetoothSupported, busy, connect, connectDemo, copyReport, error, services } from './store'

const HINTS: Record<string, string> = {
  'no-service':
    'Самокат знайшовся, але знайомого сервісу на ньому немає. Скопіюй звіт: за ним видно, що самокат показує насправді.',
  'no-characteristics': 'Сервіс є, але канали в ньому інші. Скопіюй звіт, він покаже, які саме.',
  unavailable: 'Увімкни Bluetooth і дозволь Chrome «Пристрої поблизу» в налаштуваннях Android, тоді спробуй ще раз.',
  dropped:
    "Самокат розірвав з'єднання. Закрий застосунок Teverun, перезапусти самокат і спробуй ще раз.",
  failed: 'Закрий застосунок Teverun, перезапусти самокат і спробуй ще раз.',
}

/** Why the last attempt to connect ended. Any screen can start one, so it stands above all of them. */
export function Failure() {
  const failure = error.value
  if (!failure) return null
  return (
    <section class="alert" role="alert">
      <h2>
        <Icon of="wrong" />
        Не вдалося підключитися
      </h2>
      <p>{HINTS[failure.reason]}</p>
      {(failure.reason === 'failed' || failure.reason === 'unavailable') && <p class="fine">Відповідь Chrome: {failure.message}</p>}
      {services.value.length > 0 && (
        <button onClick={copyReport}>Скопіювати звіт</button>
      )}
    </section>
  )
}

export function Home() {
  if (!bluetoothSupported) {
    return (
      <section>
        <h2>Відкрий у Chrome на Android</h2>
        <p>Firefox і браузери на iPhone не дають сайтам доступу до Bluetooth. Подивитися застосунок можна й тут, у демо.</p>
        <button class="primary" onClick={connectDemo}>
          Відкрити демо
        </button>
      </section>
    )
  }
  return (
    <>
      <section>
        <h2>Перед підключенням</h2>
        <ul class="lines">
          <li>Увімкни самокат і стань поруч.</li>
          <li>Закрий застосунок Teverun: поки він підключений, самокат може не з'явитися у списку.</li>
          <li>Увімкни Bluetooth і дозволь Chrome шукати пристрої поблизу.</li>
        </ul>
      </section>
      <section>
        <h2>Що застосунок робить із самокатом</h2>
        <p>
          Лише читає. Єдине, що він надсилає, — привітання, без якого самокат не віддає даних. Налаштування ця версія не
          змінює.
        </p>
      </section>
      <section>
        <h2>Інші способи</h2>
        <ul class="lines">
          <li>
            <button class="line" disabled={busy.value} onClick={() => connect({ showAll: true })}>
              Самоката немає у списку: показати всі пристрої
              <Arrow to="right" />
            </button>
          </li>
          <li>
            <button class="line" disabled={busy.value} onClick={connectDemo}>
              Спробувати без самоката
              <Arrow to="right" />
            </button>
          </li>
        </ul>
      </section>
    </>
  )
}
