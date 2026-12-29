import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import type { Cruise, GearSettings, MotorMode } from '../protocol/decode'
import { expectedGears, gearLabel } from './gears'
import { name, saveBackup, scooter } from './store'

const MOTORS: Record<MotorMode, string> = { dual: 'Обидва', rear: 'Задній', front: 'Передній', none: 'Жодного' }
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

  return (
    <>
      <section>
        <h2>Передачі</h2>
        <GearStrip picked={shown} onPick={setPicked} />
        <p class="fine">
          {missing.length === 0
            ? 'Усі передачі зчитано.'
            : 'Самокат показує лише ввімкнену передачу. Перемкни решту кнопкою на ньому, P знімати не треба.'}
        </p>
      </section>

      <section>
        <h2>Передача {gearLabel(shown, name.value)}</h2>
        <GearRows gear={gear} />
      </section>

      <section>
        <h2>Спільні налаштування</h2>
        <dl>
          <Row label={'Ліміт швидкості, передачі\u00a02\u00a0і\u00a03'}>{`${common.speedLimitPercent}\u00a0%`}</Row>
          <Row label="Мотори">{drive ? MOTORS[drive.motorMode] : 'немає даних'}</Row>
          <Row label="Контроль тяги (TCS)">{onOff(common.tractionControl)}</Row>
          <Row label="ABS">{onOff(common.abs)}</Row>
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
        <p class="fine">У файлі є повний номер самоката. Для публічних місць бери звіт із діагностики.</p>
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

function GearRows({ gear }: { gear: GearSettings }) {
  return (
    <dl>
      <Row label="Старт, передній мотор">{gear.frontStartLevel}</Row>
      <Row label="Старт, задній мотор">{gear.rearStartLevel}</Row>
      <Row label="Гальмування моторами (EABS)">{gear.eabsLevel}</Row>
    </dl>
  )
}

/** Fills up tile by tile while the rider switches gears on the scooter. */
function GearStrip({ picked, onPick }: { picked: number; onPick: (gear: number) => void }) {
  const { gears, activeGear } = scooter.value
  const all = [...new Set([...expectedGears(name.value), ...Object.keys(gears).map(Number)])].sort((a, b) => a - b)
  return (
    <div class="gears" role="group" aria-label="Вибір передачі">
      {all.map((g) => {
        const read = g in gears
        const label = gearLabel(g, name.value)
        return (
          <button
            key={g}
            disabled={!read}
            aria-pressed={g === picked}
            aria-label={`Передача ${label}, ${read ? 'зчитано' : 'не зчитано'}`}
            onClick={() => onPick(g)}
          >
            <span class="tile">{label}</span>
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
