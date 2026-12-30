import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import type { Cruise, GearSettings, MotorMode } from '../protocol/decode'
import { expectedGears, gearLabel } from './gears'
import { live, name, saveBackup, scooter } from './store'

const OFF = 'Вимкнено'
const MOTORS: Record<MotorMode, string> = { dual: 'Обидва', rear: 'Задній', front: 'Передній', none: 'Жодного' }
const CRUISE: Record<Cruise, string> = { off: OFF, auto: 'Автоматичний', manual: 'Ручний' }
const onOff = (value: boolean) => (value ? 'Увімкнено' : OFF)
export const NO_DATA = 'немає даних'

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
        <p class="fine">
          {missing.length === 0
            ? 'Усі передачі зчитано.'
            : live.value
              ? 'Самокат показує лише ввімкнену передачу. Перемкни решту кнопкою на ньому, P знімати не треба.'
              : 'Зчитано не всі передачі.'}
        </p>
        {/* Back on the gear that is on, the choice follows the scooter again. */}
        <GearStrip picked={shown} onPick={(g) => setPicked(g === activeGear ? null : g)} />
        <h3>Передача {gearLabel(shown, name.value)}</h3>
        <GearRows gear={gear} />
      </section>

      <section>
        <h2>Спільні налаштування</h2>
        <dl>
          <Row big label={'Ліміт швидкості, передачі\u00a02\u00a0і\u00a03'} unit="%">
            {common.speedLimitPercent}
          </Row>
          <Row label="Мотори">{drive ? MOTORS[drive.motorMode] : NO_DATA}</Row>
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

      <section class="quiet">
        <h2>Залізо</h2>
        <p>Ці значення лише для довідки. Помилка в них може спалити контролер або вбити батарею.</p>
        <dl>
          <Row label="Номінальна напруга">{common.nominalVoltage} В</Row>
          <Row label="Захист від перегріву">{common.protectionTemp} °C</Row>
          <Row label="Магніти датчика швидкості">{common.motorPolePairs}</Row>
          <Row label="Розмір колеса">{common.wheel.toLocaleString('uk')}</Row>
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
      <Row big label="Старт, передній мотор">{gear.frontStartLevel}</Row>
      <Row big label="Старт, задній мотор">{gear.rearStartLevel}</Row>
      <Row big label="Гальмування моторами (EABS)">{gear.eabsLevel}</Row>
    </dl>
  )
}

/**
 * Three things that are easy to mix up, each told its own way: the gear on screen is the ink block, the one that is on has
 * the dot, and a number stays thin until its gear is read.
 */
function GearStrip({ picked, onPick }: { picked: number; onPick: (gear: number) => void }) {
  const { gears, activeGear } = scooter.value
  const all = [...new Set([...expectedGears(name.value), ...Object.keys(gears).map(Number)])].sort((a, b) => a - b)
  const nowOrThen = live.value ? 'зараз' : 'була'
  return (
    <div class="gears" role="group" aria-label="Вибір передачі">
      {all.map((g) => {
        const read = g in gears
        const on = g === activeGear
        const label = gearLabel(g, name.value)
        return (
          <button
            key={g}
            disabled={!read}
            aria-pressed={g === picked}
            aria-label={`Передача ${label}, ${read ? 'зчитано' : 'не зчитано'}${on ? `, ${nowOrThen}` : ''}`}
            onClick={() => onPick(g)}
          >
            <b>{label}</b>
            <span class={on ? 'on' : undefined}>{on ? nowOrThen : read ? 'зчитано' : 'не зчитано'}</span>
          </button>
        )
      })}
    </div>
  )
}

/** `big` is for what the rider changes. What is off or missing stays quiet, so that the rest stands out. */
export function Row({ label, big, unit, children }: { label: string; big?: boolean; unit?: string; children: ComponentChildren }) {
  const plain = children === OFF || children === NO_DATA
  return (
    <div class={big ? 'row big' : 'row'}>
      <dt>{label}</dt>
      <dd class={plain ? 'plain' : undefined}>
        {children}
        {unit && !plain && <span class="unit">{`\u00a0${unit}`}</span>}
      </dd>
    </div>
  )
}
