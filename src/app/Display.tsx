import { Lcd } from './Lcd'
import { menuValue } from './menu'
import { hasData, scooter } from './store'

// Everything here comes from docs/display.md, with sources and levels of evidence. Change both together.

const BUTTONS: [string, string][] = [
  ['M', 'наступне число: ODO, TRIP, MAX, AVG, вольти, ампери, градуси'],
  ['M двічі', 'меню налаштувань'],
  ['+ і −', 'передача, коли P не світиться'],
  ['+ утримати', 'мотори: задній, передній, обидва'],
  ['Живлення', 'зняти P'],
  ['Живлення 3\u00a0с', 'вимкнути'],
]

const ADJUSTABLE: [string, string, string][] = [
  ['P01', 'Одиниці', '0 км, 1 милі'],
  ['P03', 'Автовимкнення', '1–60 хв, 0 ніколи'],
  ['P06', 'Ліміт швидкості', '0–100 %, передачі 2 і 3'],
  ['P07', 'Старт із поштовху', '0 не треба, 1 треба'],
  ['P08', 'Сила старту', "1 м'яко, 5 різко"],
  ['P09', 'Круїз', '0 вимкнено, краще так, 1 сам тримає швидкість'],
  ['PA', 'Автоматичне P', 'через 10–300 с, 0 ніколи'],
  ['PC', 'Гальмування моторами (EABS)', '0 вимкнено, 5 найсильніше'],
  ['PL', 'Картка NFC', '0 вимкнено, 1 увімкнено'],
]

const FACTORY: [string, string, string?][] = [
  ['P02', 'Напруга батареї'],
  ['P04', 'Діаметр колеса'],
  ['P05', 'Магніти датчика швидкості'],
  ['PE', 'Захист від перегріву'],
  ['PF', 'Пульт або пароль', 'інструкції пишуть різне'],
  ['PH', 'Один чи два мотори'],
]

const FAULTS: [string, string][] = [
  ['E1', 'фази мотора'],
  ['E2', 'датчик Холла в моторі'],
  ['E4', 'ручка газу'],
  ['E5', 'низька напруга: заряди'],
  ['E6', 'контролер'],
  ['E7', 'контролер не чує дисплея'],
  ['E8', 'перегрів: дай охолонути'],
]

export function Display() {
  return (
    <>
      <section>
        <h2>Кнопки</h2>
        <Terms list={BUTTONS} />
        <p class="fine">
          Літерою F позначено передній мотор. Задній на намальованому колесі R, а біля ампер і градусів A.
        </p>
      </section>

      <section>
        <h2>Як змінити налаштування</h2>
        <p>Самокат стоїть, на екрані P. Приклад: сила старту з 2 на 3. Перший раз спробуй на P01, там лише км і милі.</p>
        <ol class="steps">
          <li>
            <Lcd big="P01" small="0" />
            <span>
              <b>Двічі «M».</b> Зверху номер пункту, знизу його значення.
            </span>
          </li>
          <li>
            <Lcd big="P08" small="2" />
            <span>
              <b>«+» і «−»</b> гортають пункти.
            </span>
          </li>
          <li>
            <Lcd big="P08" small="2" blinking />
            <span>
              <b>Двічі «M»:</b> значення блимає.
            </span>
          </li>
          <li>
            <Lcd big="P08" small="3" blinking />
            <span>
              <b>«+» і «−»</b> міняють його.
            </span>
          </li>
          <li>
            <Lcd big="00.0" />
            <span>
              <b>Двічі «M»:</b> збережено, меню закрилося.
            </span>
          </li>
        </ol>
        <p>Вийти без змін: догортай до P01 і двічі «M». Якщо число заблимало, ще раз двічі.</p>
        <p>Кроки взято з інструкцій 2026 року, але саме твоєї версії в них немає. Тож може бути й інакше:</p>
        <ul>
          <li>«+» змінив число під P01, а не номер. Натисни «−» і вимкни самокат: у такому меню легко зіпсувати напругу.</li>
          <li>Крок 3 закрив меню. Тоді число відкриває й зберігає утримання «M».</li>
        </ul>
      </section>

      <section>
        <h2>Що можна міняти</h2>
        <p>
          {hasData.value
            ? 'Праворуч числа, які передав самокат. На його екрані мають бути такі самі. Якщо ні, пункт не чіпай.'
            : "Підключи самокат, і праворуч з'являться його числа. Якщо на екрані інше, пункт не чіпай."}
        </p>
        <dl>
          {ADJUSTABLE.map(([code, name, note]) => (
            <Item key={code} code={code} name={name} note={note} />
          ))}
        </dl>
      </section>

      <section>
        <h2>Чого не чіпати</h2>
        <p>Помилка тут може вбити батарею або вимкнути захист. Змінилося випадково? Одразу поверни, що було.</p>
        <dl class="factory">
          {FACTORY.map(([code, name, note]) => (
            <Item key={code} code={code} name={name} note={note} />
          ))}
        </dl>
      </section>

      <section>
        <h2>Коди помилок</h2>
        <Terms list={FAULTS} narrow />
        <p class="fine">З усіма, крім E5 та E8, вимкни й не їдь: це до сервісу.</p>
      </section>
    </>
  )
}

function Terms({ list, narrow }: { list: [string, string][]; narrow?: boolean }) {
  return (
    <dl class={narrow ? 'terms narrow' : 'terms'}>
      {list.map(([term, meaning]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{meaning}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * An item of the menu. A value that has changed since the scooter was connected is shown as "2 → 3", one that the app
 * cannot tell as "?".
 */
function Item({ code, name, note }: { code: string; name: string; note?: string }) {
  const { was, now } = menuValue(code, scooter.value)
  const changed = was !== now
  const shown = (value: string | undefined) => value ?? (hasData.value ? '?' : '')
  return (
    <div class="item">
      <dt>
        <Lcd big={code} />
        <span>
          <b>{name}</b>
          {note && <span class="fine">{note}</span>}
        </span>
      </dt>
      <dd class={changed ? 'changed' : undefined}>{changed ? `${shown(was)} → ${shown(now)}` : shown(now)}</dd>
    </div>
  )
}
