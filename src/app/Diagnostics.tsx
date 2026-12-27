import { speedKmh } from '../protocol/decode'
import type { Verdict } from '../protocol/verdict'
import { maskFrame, maskName } from '../privacy'
import { copyReport, name, scooter, services, traffic, verdict } from './store'
import { Row } from './Settings'

const TONE: Partial<Record<Verdict['kind'], string>> = { ok: 'good', waiting: '', partial: '' }

function explain(v: Verdict): string {
  switch (v.kind) {
    case 'waiting':
      return 'Збираємо перші пакети, це займає до десяти секунд.'
    case 'silent':
      return 'Сервіс є, але даних немає. Закрий застосунок Teverun, перезапусти самокат і підключись ще раз.'
    case 'garbled':
      return 'Самокат щось надсилає, але майже нічого з цього не схоже на відомий протокол. Скопіюй звіт, щоб розібратися.'
    case 'stalled':
      return "Дані йшли й зупинилися, числа нижче вже застарілі. Від'єднайся, перезапусти самокат і підключись ще раз."
    case 'incomplete':
      return `Пакети правильні, але бракує потрібних: ${v.missing.join(', ')}. Скопіюй звіт, щоб розібратися.`
    case 'suspicious':
      return `Формат той самий, але значення не сходяться: ${v.problems.join('; ')}.`
    case 'partial':
      return 'Пакети й числа сходяться, лише режим моторів самокат позначає не так, як в описі. Порівняй решту з екраном самоката.'
    case 'ok':
      return 'Пакети проходять перевірку, а числа в них правдоподібні. Порівняй їх з екраном самоката.'
  }
}

export function Diagnostics() {
  const { pack, cells, ride, versions, drive, common, faults, frames } = scooter.value
  return (
    <>
      <section class={TONE[verdict.value.kind] ?? 'alert'}>
        <h2>Чи підходить протокол</h2>
        <p>{explain(verdict.value)}</p>
        <button class="primary" onClick={copyReport}>
          Скопіювати звіт
        </button>
        <p class="fine">Номер рами й серійник батареї у звіт не потрапляють.</p>
      </section>

      <section>
        <h2>Звір з екраном самоката</h2>
        <dl>
          <Row label="Заряд">{pack ? `${pack.soc} %` : 'немає даних'}</Row>
          <Row label="Напруга">{!pack ? 'немає даних' : pack.voltage === null ? 'самокат не передає' : `${pack.voltage} В`}</Row>
          <Row label="Пробіг">{ride ? `${ride.odometerKm} км` : 'немає даних'}</Row>
          <Row label="Швидкість">
            {drive && common ? `${speedKmh(drive.speedRaw, common.wheel).toFixed(0)} км/год` : 'немає даних'}
          </Row>
          <Row label="Комірки, мін. і макс.">
            {cells ? `${cells.minCellMv} і ${cells.maxCellMv} мВ` : 'немає даних'}
          </Row>
          <Row label="Цикли заряду">{cells ? cells.cycles : 'немає даних'}</Row>
          <Row label="Помилки">
            {!faults ? 'немає даних' : faults.length === 0 ? 'Немає' : faults.map((f) => `№${f.index} (рівень ${f.severity})`).join(', ')}
          </Row>
          <Row label="Нерозпізнані байти">
            {traffic.value.dropped} з {traffic.value.received}
          </Row>
          <Row label="Прошивка">{versions?.software ?? 'немає даних'}</Row>
          <Row label="Назва">{maskName(name.value)}</Row>
        </dl>
      </section>

      <section>
        <h2>Пакети</h2>
        {Object.keys(frames).length === 0 && <p>Поки що жодного.</p>}
        <dl class="frames">
          {Object.entries(frames)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([id, f]) => (
              <div key={id}>
                <dt>
                  {id}, отримано {f.count}
                </dt>
                <dd>{maskFrame(id, f.lastHex)}</dd>
              </div>
            ))}
        </dl>
      </section>

      <section>
        <h2>Сервіси Bluetooth</h2>
        <dl class="frames">
          {services.value.map((s) => (
            <div key={s.uuid}>
              <dt>{s.uuid}</dt>
              {s.characteristics.map((c) => (
                <dd key={c.uuid}>
                  {c.uuid} ({c.properties.join(', ')})
                </dd>
              ))}
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}
