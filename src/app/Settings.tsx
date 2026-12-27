import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import type { Cruise, GearSettings, MotorMode } from '../protocol/decode'
import { expectedGears, gearLabel } from './gears'
import { name, saveBackup, scooter } from './store'

const MOTORS: Record<MotorMode, string> = { dual: 'Обидва', rear: 'Задній', front: 'Передній', unknown: 'Не розпізнано' }
const CRUISE: Record<Cruise, string> = { off: 'Вимкнено', auto: 'Автоматичний', manual: 'Ручний' }
const onOff = (value: boolean) => (value ? 'Увімкнено' : 'Вимкнено')

export function Settings() {
  const { gears, activeGear, common, drive } = scooter.value
  const [picked, setPicked] = useState<number | null>(null)
  if (!common) return null

  const read = Object.keys(gears).map(Number)
  const shown = picked !== null && gears[picked] ? picked : activeGear!
  const gear = gears[shown]!
  const missing = expectedGears(name.value).filter((g) => !gears[g])
  const speedUnit = common.miles ? 'миль/год' : 'км/год'

  return (
    <>
      <section>
        <h2>Передачі</h2>
        <GearStrip picked={shown} onPick={setPicked} />
        <p class="fine">
          {missing.length === 0
            ? 'Усі передачі зчитано.'
            : 'Самокат показує лише ввімкнену передачу. Перемкни решту кнопкою на ньому, і стовпчики заповняться.'}
        </p>
      </section>

      <section>
        <h2>Передача {gearLabel(shown, name.value)}</h2>
        <GearRows gear={gear} speedUnit={speedUnit} />
      </section>

      <section>
        <h2>Для всіх передач</h2>
        <dl>
          <Row label="Мотори">{MOTORS[drive?.motorMode ?? 'unknown']}</Row>
          <Row label="Контроль тяги (TCS)">{onOff(common.tractionControl)}</Row>
          <Row label="ABS">{onOff(common.abs)}</Row>
          <Row label="Загальний ліміт">
            {common.mainSpeedLimit} {speedUnit}
          </Row>
          <Row label="Круїз">{CRUISE[common.cruise]}</Row>
          <Row label="Eco">{onOff(common.eco)}</Row>
        </dl>
      </section>

      <section>
        <h2>Бекап</h2>
        <p>
          {missing.length === 0
            ? 'У файл підуть усі передачі.'
            : `У файл підуть лише зчитані передачі: ${read.map((g) => gearLabel(g, name.value)).join(', ')}.`}
        </p>
        <button class="primary" onClick={saveBackup}>
          Зберегти бекап
        </button>
      </section>

      <section>
        <h2>Залізо</h2>
        <p class="fine">Ці значення лише для довідки. Помилка в них може спалити контролер або вбити батарею.</p>
        <dl>
          <Row label="Номінальна напруга">{common.nominalVoltage} В</Row>
          <Row label="Захист від перегріву">{common.protectionTemp} °C</Row>
          <Row label="Пар полюсів мотора">{common.motorPolePairs}</Row>
          <Row label="Розмір колеса">{common.wheel}</Row>
          <Row label="Струм, передній і задній">
            {gear.frontCurrent} і {gear.rearCurrent}
          </Row>
        </dl>
      </section>
    </>
  )
}

function GearRows({ gear, speedUnit }: { gear: GearSettings; speedUnit: string }) {
  return (
    <dl>
      <Row label="Ліміт швидкості">
        {gear.speedLimit} {speedUnit}
      </Row>
      <Row label="Старт, передній мотор">{gear.frontStartLevel}</Row>
      <Row label="Старт, задній мотор">{gear.rearStartLevel}</Row>
      <Row label="Гальмування моторами (EABS)">{gear.eabsLevel}</Row>
    </dl>
  )
}

/** Fills up column by column while the rider switches gears on the scooter. */
function GearStrip({ picked, onPick }: { picked: number; onPick: (gear: number) => void }) {
  const { gears, activeGear } = scooter.value
  const all = [...new Set([...expectedGears(name.value), ...Object.keys(gears).map(Number)])].sort((a, b) => a - b)
  const top = Math.max(...Object.values(gears).map((g) => g.speedLimit), 1)
  return (
    <div class="gears" role="group" aria-label="Вибір передачі">
      {all.map((g) => {
        const gear = gears[g]
        const label = gearLabel(g, name.value)
        return (
          <button
            key={g}
            disabled={!gear}
            aria-pressed={g === picked}
            aria-label={gear ? `Передача ${label}, ліміт ${gear.speedLimit}` : `Передача ${label}, не зчитано`}
            onClick={() => onPick(g)}
          >
            <span class="track">
              {gear && (
                <span class="bar" style={{ height: `${Math.max(12, (gear.speedLimit / top) * 100)}%` }}>
                  {gear.speedLimit}
                </span>
              )}
            </span>
            <span class="gear-name">{label}</span>
            <span class="gear-now">{g === activeGear ? 'зараз' : ''}</span>
          </button>
        )
      })}
    </div>
  )
}

export function Row({ label, children }: { label: string; children: ComponentChildren }) {
  return (
    <div class="row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}
