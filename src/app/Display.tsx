import { Lcd } from './Lcd'
import { menuValue } from './menu'
import { bluetoothSupported, hasData, scooter } from './store'

// Everything here comes from docs/display.md, with sources and levels of evidence. Change both together.

const BUTTONS: [string, string][] = [
  ['M', 'наступне число: ODO, TRIP, MAX, AVG, вольти, ампери, градуси'],
  ['M двічі', 'меню налаштувань'],
  ['+ і −', 'передача. Коли світиться P, вона теж перемикається, але на екрані цього не видно'],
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
  ['PL', 'Картка NFC', '0 вимкнено, 1 увімкнено. Як вмикати самокат без неї, інструкції не кажуть'],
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
        <h2>Перший раз</h2>
        <p>
          Підказку складено за інструкціями 2026 року, але саме твоєї версії в них немає. Тож спершу перевір меню, це нічого не
          змінює. Самокат стоїть, на екрані P.
        </p>
        <ol>
          <li>
            <b>Двічі швидко «M».</b> З'явиться P01.
          </li>
          <li>
            <b>Раз «+», тоді раз «−».</b> З'явиться P02, а тоді знову P01.
            <p class="fine">
              P01 стоїть, а міняється число під ним? Лиши його таким, як було, і вимкни самокат. Таке меню одразу зберігає все,
              що зачепиш, і кроки нижче не для нього.
            </p>
          </li>
          <li>
            <b>Двічі «M».</b> Число під P01 заблимає.
            <p class="fine">
              Натомість закрилося меню? Перевірку закінчено, але число тут міняють трохи інакше: дивись примітку під кроками
              нижче.
            </p>
          </li>
          <li>
            <b>Ще раз двічі «M».</b> Меню закриється, усе лишиться як було.
          </li>
        </ol>
        <p>Щось пішло не так, нічого більше не тисни: 3 с тримай живлення, і самокат вимкнеться.</p>
      </section>

      <section>
        <h2>Як змінити налаштування</h2>
        <p>Самокат стоїть, на екрані P. Приклад: сила старту з 2 на 3.</p>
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
        <p>Вийти без змін:</p>
        <ul>
          <li>число блимає: поверни, що було, і зроби крок 5;</li>
          <li>не блимає: двічі «M». Якщо від цього заблимало, одразу зроби крок 5.</li>
        </ul>
        <p class="fine">
          Якщо меню закрилося на третьому кроці перевірки, то тут у кроках 3 і 5 «M» не тисни двічі, а тримай. Меню після
          цього лишиться відкритим, закрий його: двічі «M». На головному екрані «M» не тримай, це перемикає мотори.
        </p>
      </section>

      <section>
        <h2>Що можна міняти</h2>
        {hasData.value ? (
          <p>
            Праворуч числа, які передав самокат. На його екрані мають бути такі самі. Якщо ні, пункт не чіпай. Де «?»,
            застосунок числа не знає.
          </p>
        ) : (
          bluetoothSupported && (
            <p>
              Підключи самокат, перш ніж відкривати його меню: праворуч з'являться його числа, а змінене матиме стрілку, як-от
              «2 → 3».
            </p>
          )
        )}
        <dl>
          {ADJUSTABLE.map(([code, name, note]) => (
            <Item key={code} code={code} name={name} note={note} />
          ))}
        </dl>
      </section>

      <section>
        <h2>Чого не чіпати</h2>
        <p>
          Помилка тут може вбити батарею або вимкнути захист. Щось випадково змінилося в меню? Одразу поверни, що було, а перед
          їздою перемкни всі три передачі: на кожній має бути старе число.
        </p>
        <dl class="factory">
          {FACTORY.map(([code, name, note]) => (
            <Item key={code} code={code} name={name} note={note} />
          ))}
        </dl>
      </section>

      <section>
        <h2>Коди помилок</h2>
        <p>Побачиш такий код, одразу зупинись.</p>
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

/** An item of the menu. A value that is not what it was at first is shown as "2 → 3", one that the app cannot tell as "?". */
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
