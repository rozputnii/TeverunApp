import { speedKmh } from '../protocol/decode'
import type { Verdict } from '../protocol/verdict'
import { maskFrame, maskName } from '../privacy'
import { verdictState } from './Header'
import { Icon } from './Icon'
import { copyReport, name, scooter, services, traffic, verdict } from './store'
import { NO_DATA, Row } from './Settings'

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
    case 'ok':
      return 'Пакети проходять перевірку, а числа в них правдоподібні. Порівняй їх з екраном самоката.'
  }
}

export function Diagnostics() {
  const { pack, cells, ride, versions, drive, common, faults, frames } = scooter.value
  return (
    <>
      <section>
        <h2>
          <Icon of={verdictState(verdict.value)} />
          Чи підходить протокол
        </h2>
        <p>{explain(verdict.value)}</p>
        <button class="primary" onClick={copyReport}>
          Скопіювати звіт
        </button>
        <p class="fine">Номер рами й серійник батареї у звіт не потрапляють.</p>
      </section>

      <section>
        <h2>Порівняй з екраном самоката</h2>
        <dl>
          <Row big label="Заряд" unit="%">
            {pack ? pack.soc : NO_DATA}
          </Row>
          <Row big label="Напруга" unit="В">
            {pack?.voltage ? pack.voltage.toLocaleString('uk', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : NO_DATA}
          </Row>
          <Row big label="Пробіг" unit="км">
            {ride ? ride.odometerKm : NO_DATA}
          </Row>
          <Row big label="Швидкість" unit="км/год">
            {drive && common ? speedKmh(drive.speedRaw, common.wheel).toFixed(0) : NO_DATA}
          </Row>
          <Row label="Комірки, мін. і макс.">
            {cells ? `${cells.minCellMv} і ${cells.maxCellMv} мВ` : NO_DATA}
          </Row>
          <Row label="Цикли заряду">{cells ? cells.cycles : NO_DATA}</Row>
          <Row label="Помилки">
            {!faults ? NO_DATA : faults.length === 0 ? 'Немає' : faults.map((f) => `№${f.index} (рівень ${f.severity})`).join(', ')}
          </Row>
          <Row label="Нерозпізнані байти">
            {traffic.value.dropped} з {traffic.value.received}
          </Row>
          <Row label="Прошивка">{versions?.software ?? NO_DATA}</Row>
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
