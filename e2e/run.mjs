// Checks the built site in a real Chrome against a fake scooter. Run `npm run build` first.
import assert from 'node:assert/strict'
import { cpSync, existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { CHARGED_66 } from '../src/protocol/fixtures/blade-mini-ultra.ts'

const GREETING = 'aa 01 10 00 ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff 50'
const SHOTS = 'e2e/shots'

const chrome = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  ...globSync(`${process.env.PLAYWRIGHT_BROWSERS_PATH ?? '/opt/pw-browsers'}/chromium-*/chrome-linux*/chrome`),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((path) => path && existsSync(path))
if (!chrome) {
  console.error('NOT_RUN: Chrome not found. Set CHROME_PATH.')
  process.exit(1)
}

rmSync(SHOTS, { recursive: true, force: true })
mkdirSync(SHOTS, { recursive: true })
const server = await preview({ preview: { port: 4173, strictPort: false }, logLevel: 'error' })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] })
const problems = []

async function open(options, { fakeClock = false, at = url, bluetooth = true } = {}) {
  const context = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 412, height: 892 }, ...options })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
  if (fakeClock) await page.clock.install()
  if (bluetooth) await page.addInitScript({ path: 'e2e/fake-bluetooth.js' })
  else await page.addInitScript(() => delete Navigator.prototype.bluetooth)
  await page.goto(at)
  return { context, page }
}

/** Everything the page shows as "label: value". */
const rows = (page) =>
  page.locator('.row').evaluateAll((all) =>
    Object.fromEntries(all.map((row) => [...row.children].map((cell) => cell.textContent.replaceAll('\u00a0', ' ')))),
  )

/** The menu of the scooter's display as the tab lists it: "P08": "2". */
const menu = (page) =>
  page.locator('.item').evaluateAll((all) =>
    Object.fromEntries(all.map((item) => [item.querySelector('[role=img]').ariaLabel, item.querySelector('dd').textContent])),
  )
/** The names and notes next to the item numbers in one of the two lists. */
const names = (page, list) =>
  page.locator(`${list} .item`).evaluateAll((all) =>
    all.map((item) => [item.querySelector('[role=img]').ariaLabel, ...[...item.querySelectorAll('b, .fine')].map((e) => e.textContent)].join(' | ')),
  )

const BUILT_AT = /\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z/
/** The text of the built page, and of the script and the stylesheet it names. */
const built = (() => {
  const page = readFileSync('dist/index.html', 'utf8')
  const read = (kind) => {
    const file = page.match(new RegExp(`assets/[^"]+\\.${kind}`))[0]
    return { file, text: readFileSync(join('dist', file), 'utf8') }
  }
  return { page, js: read('js'), css: read('css') }
})()
/** Fails unless the start screen names the release built at this time. The browser writes the date, as Node may write it another way. */
async function showsVersion(page, iso) {
  const label = await page.getByText(/^Версія від /).textContent()
  const date = await page.evaluate(
    (at) => new Date(at).toLocaleString('uk', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }),
    iso,
  )
  assert.equal(label, `Версія від ${date}`)
}

/** Steps that share the first page or the clipboard, which is one for the whole browser. They run in this order. */
const inOrder = []
/** Steps with a page of their own. They run next to the others, a few at a time. */
const apart = []
const step = (name, run) => inOrder.push({ name, run })
const stepApart = (name, run) => apart.push({ name, run })
async function work(steps) {
  for (let next = steps.shift(); next; next = steps.shift()) {
    await next.run()
    console.log(`ok  ${next.name}`)
  }
}

try {
  const { context, page } = await open({ permissions: ['clipboard-read', 'clipboard-write'] })
  const button = (name) => page.getByRole('button', { name })
  const shot = (name) => page.screenshot({ path: `${SHOTS}/${name}.png` })

  step('says on the start screen when this version was built', async () => {
    const [builtAt] = built.js.text.match(BUILT_AT)
    assert.ok(Math.abs(Date.parse(builtAt) - statSync('dist/index.html').mtimeMs) < 60_000, 'the time of this very build')
    await showsVersion(page, builtAt)
  })
  step('connects and recognizes the protocol', async () => {
    await shot('1-home')
    await button('Підключити самокат').click()
    await page.getByText('Підключено, протокол підходить').waitFor()
  })
  step('collects gears as the rider switches them', async () => {
    await button('Передача 2, зчитано').waitFor()
    await page.evaluate(() => (window.fakeScooter.gear = 3))
    await button('Передача 3, зчитано').waitFor()
    await page.getByText('65 %').waitFor()
    await page.waitForTimeout(400)
    await shot('2-settings')
  })
  step('saves a backup with both gears', async () => {
    const [download] = await Promise.all([page.waitForEvent('download'), button('Зберегти бекап').click()])
    const backup = JSON.parse(readFileSync(await download.path(), 'utf8'))
    assert.deepEqual(Object.keys(backup.raw.gears), ['2', '3'])
  })
  step('opens every screen from its top', async () => {
    const scrolled = () => page.evaluate(() => scrollY)
    await page.evaluate(() => scrollTo(0, 1e5))
    assert.ok((await scrolled()) > 0)
    await button('Діагностика').click()
    await page.getByRole('heading', { name: 'Чи підходить протокол' }).waitFor()
    assert.equal(await scrolled(), 0)
    assert.equal((await rows(page)).Напруга, '63.0 В', 'whole volts have tenths as well')
  })
  step('copies a report without the scooter number', async () => {
    await button('Скопіювати звіт').click()
    await page.getByText('Звіт скопійовано').waitFor()
    const report = await page.evaluate(() => navigator.clipboard.readText())
    assert.match(report, /verdict: ok/)
    assert.doesNotMatch(report, /FAKE0001/)
    await shot('3-diagnostics')
  })
  step('sends the scooter only the greeting', async () => {
    const written = await page.evaluate(() => window.fakeScooter.written)
    assert.deepEqual([...new Set(written)], [GREETING])
  })
  step('keeps the data on screen when the link drops', async () => {
    await page.evaluate(() => window.fakeScooter.drop())
    await page.getByText("Від'єднано, дані станом на").waitFor()
  })
  step('shows what the display and the stock app of the owner showed', async () => {
    const real = await open({ permissions: ['clipboard-read', 'clipboard-write'] })
    const tap = (name) => real.page.getByRole('button', { name }).click()
    await real.page.evaluate((report) => Object.assign(window.fakeScooter, { report, gear: 1 }), CHARGED_66)
    await tap('Підключити самокат')
    for (const gear of [1, 2, 3]) {
      await real.page.evaluate((g) => (window.fakeScooter.gear = g), gear)
      await real.page.getByRole('button', { name: `Передача ${gear}, зчитано` }).waitFor()
    }
    await real.page.getByText('Усі передачі зчитано.').waitFor()
    const shared = {
      'Старт, передній мотор': '2',
      'Старт, задній мотор': '2',
      'Гальмування моторами (EABS)': '3',
      'Ліміт швидкості, передачі 2 і 3': '100 %',
      Мотори: 'Обидва',
      'Контроль тяги (TCS)': 'Вимкнено',
      ABS: 'Вимкнено',
      Круїз: 'Вимкнено',
      Eco: 'Вимкнено',
      'Номінальна напруга': '60 В',
      'Захист від перегріву': '110 °C',
      'Пар полюсів мотора': '30',
      'Розмір колеса': '10',
    }
    for (const [gear, current] of [[1, 15], [2, 15], [3, 25]]) {
      await tap(`Передача ${gear}, зчитано`)
      await real.page.getByRole('heading', { name: `Передача ${gear}`, exact: true }).waitFor()
      assert.deepEqual(await rows(real.page), { ...shared, 'Струм, передній і задній': `${current} і ${current}` })
    }
    const [download] = await Promise.all([real.page.waitForEvent('download'), tap('Зберегти бекап')])
    const { raw } = JSON.parse(readFileSync(await download.path(), 'utf8'))
    assert.deepEqual(raw, { gears: CHARGED_66.gears, drive: CHARGED_66.drive, ride: CHARGED_66.ride })

    await tap('Діагностика')
    const { 'Нерозпізнані байти': dropped, ...shown } = await rows(real.page)
    assert.match(dropped, /^0 з \d+$/)
    assert.deepEqual(shown, {
      Заряд: '66 %',
      Напруга: '60.2 В',
      Пробіг: '133 км',
      Швидкість: '0 км/год',
      'Комірки, мін. і макс.': 'немає даних',
      'Цикли заряду': 'немає даних',
      Помилки: 'немає даних',
      Прошивка: '2.0.19',
      Назва: 'T2F…',
    })
    await tap('Скопіювати звіт')
    await real.page.getByText('Звіт скопійовано').waitFor()
    const report = await real.page.evaluate(() => navigator.clipboard.readText())
    const { gears, versions, pack, drive, ride } = CHARGED_66
    // The report the owner sent, apart from the counters, the masked frame number and the gear that was on.
    assert.equal(
      report.slice(report.indexOf('frames:')).replace(/ x\d+/g, ''),
      ['frames:', `  43  ${versions}`, `  52  ${pack}`, `  71  ${gears[3]}`, `  72  ${drive}`, `  73  ${ride}`]
        .concat('', 'gears:', `  1  ${gears[1]}`, `  2  ${gears[2]}`, `  3  ${gears[3]}`)
        .join('\n'),
    )
    const lastData = Date.parse(report.match(/^last data: (.+)$/m)[1])
    assert.ok(Math.abs(Date.now() - lastData) < 5000, 'the report tells the time of the data')

    // At 51.2 V the only byte of the voltage that comes is 0, just like an empty field.
    await real.page.evaluate((report) => (window.fakeScooter.report = report), {
      ...CHARGED_66,
      pack: '55 52 00 00 00 00 00 00 08 08 08 08 00 00 00 00 00 00 00 6B',
    })
    await real.page.getByText('8 %', { exact: true }).waitFor()
    assert.equal((await rows(real.page)).Напруга, 'немає даних')
  })
  stepApart('explains the display of the scooter, with its own numbers once connected', async () => {
    const help = await open()
    const { page } = help
    const tab = (name) => page.getByRole('navigation').getByRole('button', { name })
    const tabs = () => page.getByRole('navigation').getByRole('button').allTextContents()
    const stands = (current) => page.locator('nav [aria-current=page]').filter({ hasText: current }).waitFor()
    /** The page from top to bottom, on a phone as long as that. */
    const whole = async (name) => {
      const height = await page.evaluate(() => document.documentElement.scrollHeight)
      await page.setViewportSize({ width: 412, height })
      await page.screenshot({ path: `${SHOTS}/${name}.png`, animations: 'disabled' })
      await page.setViewportSize({ width: 412, height: 892 })
    }
    await page.evaluate((report) => Object.assign(window.fakeScooter, { report, gear: 1 }), CHARGED_66)

    assert.deepEqual(await tabs(), ['Підключення', 'Дисплей'])
    await stands('Підключення')
    await tab('Дисплей').click()
    await stands('Дисплей')
    await page.getByRole('heading', { name: 'Кнопки' }).waitFor()
    // A wrong name here sends the rider to the wrong item. The six at the end can ruin the battery or the controller.
    assert.deepEqual(await names(page, 'dl:not(.factory)'), [
      'P01 | Одиниці | 0 км, 1 милі',
      'P03 | Автовимкнення | 1–60 хв, 0 ніколи',
      'P06 | Ліміт швидкості | 0–100 %, передачі 2 і 3',
      'P07 | Старт із поштовху | 0 не треба, 1 треба',
      "P08 | Сила старту | 1 м'яко, 5 різко",
      'P09 | Круїз | 0 вимкнено, краще так, 1 сам тримає швидкість',
      'PA | Автоматичне P | через 10–300 с, 0 ніколи',
      'PC | Гальмування моторами (EABS) | 0 вимкнено, 5 найсильніше',
      'PL | Картка NFC | 1 увімкнено, 0 вимкнено. Як тоді вмикати самокат, інструкції не кажуть',
    ])
    assert.deepEqual(await names(page, '.factory'), [
      'P02 | Напруга батареї',
      'P04 | Діаметр колеса',
      'P05 | Магніти датчика швидкості',
      'PE | Захист від перегріву',
      'PF | Пульт або пароль | інструкції пишуть різне',
      'PH | Один чи два мотори',
    ])
    assert.deepEqual(new Set(Object.values(await menu(page))), new Set(['']))
    await page.getByText('Підключи самокат, перш ніж відкривати його меню').waitFor()
    // It names a tab that is there only with a scooter.
    const whereGear = page.getByText('видно у вкладці «Налаштування»')
    assert.equal(await whereGear.count(), 0)
    await whole('7-display')

    // An attempt that fails says so right here, although the rider has scrolled down while it was going on.
    const foreign = (value) => page.evaluate((v) => (window.fakeScooter.foreign = v), value)
    await foreign(true)
    await page.getByRole('button', { name: 'Підключити самокат' }).click()
    await page.getByRole('button', { name: 'Скасувати' }).waitFor()
    await page.evaluate(() => scrollTo(0, 1e5))
    await page.getByRole('alert').getByText('знайомого сервісу на ньому немає').waitFor()
    assert.equal(await page.evaluate(() => scrollY), 0)
    await stands('Дисплей')
    await foreign(false)

    await page.getByRole('button', { name: 'Підключити самокат' }).click()
    await page.getByText('Праворуч числа, які передав самокат.').waitFor()
    await whereGear.waitFor()
    assert.deepEqual(await tabs(), ['Налаштування', 'Діагностика', 'Дисплей'])
    await stands('Дисплей')
    const own = {
      P01: '0', P03: '10', P06: '100', P07: '0', P08: '2', P09: '0', PA: '40', PC: '3', PL: '?',
      P02: '60', P04: '10.0', P05: '30', PE: '110', PF: '?', PH: '?',
    }
    assert.deepEqual(await menu(page), own)

    // The rider sets the start strength from 2 to 3 on the scooter, and by mistake the voltage from 60 to 72.
    await page.evaluate(() => {
      const report = structuredClone(window.fakeScooter.report)
      report.gears[1] = '55 71 00 01 00 1E 64 6E 33 33 14 64 0F 0F 30 48 00 00 23 20'
      window.fakeScooter.report = report
    })
    const slip = page.locator('.factory .changed').filter({ hasText: '60 → 72' })
    await slip.waitFor()
    assert.deepEqual(await menu(page), { ...own, P08: '2 → 3', P02: '60 → 72' })
    assert.equal(await page.locator('.factory .changed').count(), 1)
    await whole('8-display-connected')

    // Switching the scooter off does not hide it, nor does the way over the start screen.
    const drop = () => page.evaluate(() => window.fakeScooter.drop())
    await drop()
    await page.getByRole('button', { name: 'Підключити знову' }).click()
    await slip.waitFor()
    await drop()
    await page.getByRole('button', { name: 'На початок' }).click()
    await page.getByRole('heading', { name: 'Перед підключенням' }).waitFor()
    await stands('Підключення')
    await page.getByRole('button', { name: 'Підключити самокат' }).click()
    await tab('Налаштування').waitFor()
    await tab('Дисплей').click()
    await slip.waitFor()

    // Set right again, and only the wanted change is left.
    await page.evaluate((report) => (window.fakeScooter.report = report), {
      ...CHARGED_66,
      gears: { 1: '55 71 00 01 00 1E 64 6E 33 33 14 64 0F 0F 30 3C 00 00 23 4A' },
    })
    await slip.waitFor({ state: 'detached' })
    assert.deepEqual(await menu(page), { ...own, P08: '2 → 3' })
    assert.deepEqual([...new Set(await page.evaluate(() => window.fakeScooter.written))], [GREETING])
  })
  stepApart('stops connecting when the rider changes their mind', async () => {
    const hasty = await open()
    await hasty.page.getByRole('button', { name: 'Підключити самокат' }).click()
    await hasty.page.getByRole('button', { name: 'Скасувати' }).click()
    await hasty.page.getByText('Не підключено').waitFor()
    // Longer than connecting takes.
    await hasty.page.waitForTimeout(2000)
    assert.equal(await hasty.page.getByRole('banner').getByText('Не підключено').count(), 1)
    assert.equal(await hasty.page.getByRole('alert').count(), 0)
    assert.deepEqual(await hasty.page.evaluate(() => window.fakeScooter.written), [])
  })
  stepApart('points a browser without Bluetooth to the right one, with the demo and the version', async () => {
    const other = await open({}, { bluetooth: false })
    await other.page.getByRole('heading', { name: 'Відкрий у Chrome на Android' }).waitFor()
    await other.page.getByText(/^Версія від /).waitFor()
    assert.equal(await other.page.getByRole('button', { name: 'Підключити самокат' }).count(), 0)
    await other.page.getByRole('button', { name: 'Дисплей' }).click()
    await other.page.getByRole('heading', { name: 'Що можна міняти' }).waitFor()
    assert.equal(await other.page.getByText('Підключи самокат').count(), 0)
    await other.page.getByRole('button', { name: 'Підключення' }).click()
    await other.page.getByRole('button', { name: 'Відкрити демо' }).click()
    await other.page.getByText('Демо: це вигаданий самокат').waitFor()
  })
  stepApart('connects again without the list and starts a new reading', async () => {
    const again = await open()
    const tap = (name) => again.page.getByRole('button', { name }).click()
    await tap('Підключити самокат')
    await again.page.getByRole('button', { name: 'Передача 2, зчитано' }).waitFor()
    await again.page.evaluate(() => {
      window.fakeScooter.drop()
      window.fakeScooter.gear = 1
    })
    await tap('Підключити знову')
    await again.page.getByRole('button', { name: 'Передача 1, зчитано' }).waitFor()
    await again.page.getByRole('button', { name: 'Передача 2, не зчитано' }).waitFor()
    assert.equal(await again.page.evaluate(() => window.fakeScooter.choosers), 1)
  })
  stepApart('shows a new release at the next visit, and never half of one', async () => {
    const site = mkdtempSync(join(tmpdir(), 'blade-'))
    cpSync('dist', site, { recursive: true })
    // Like GitHub Pages: 404 when a file is missing, not the start page, and ten minutes in which the browser may reuse it.
    const updating = await preview({
      appType: 'mpa',
      build: { outDir: site },
      preview: { port: 4174, strictPort: false, headers: { 'Cache-Control': 'max-age=600' } },
      logLevel: 'error',
    })
    /** Publishes the same app built at another time, with new file names. What it is `without` never arrives. */
    const release = (iso, { without } = {}) => {
      let page = built.page
      for (const kind of ['js', 'css']) {
        const name = `assets/index-${iso.slice(0, 10)}.${kind}`
        if (kind !== without) writeFileSync(join(site, name), built[kind].text.replace(BUILT_AT, iso))
        page = page.replace(built[kind].file, name)
      }
      writeFileSync(join(site, 'index.html'), page)
    }
    try {
      const [start] = updating.resolvedUrls.local
      const phone = await open({}, { at: start })
      const visit = async (expected, { offline }) => {
        await phone.context.setOffline(offline)
        await phone.page.goto(start)
        await showsVersion(phone.page, expected)
      }
      const visits = async (expected) => {
        await visit(expected, { offline: false })
        await visit(expected, { offline: true })
        await phone.context.setOffline(false)
      }
      await phone.page.evaluate(() => navigator.serviceWorker.ready)
      const second = '2030-01-02T03:04:05.678Z'
      release(second)
      await visits(second)
      const last = '2030-02-03T04:05:06.789Z'
      release(last, { without: 'js' })
      await visits(second)
      release('2030-03-04T05:06:07.890Z', { without: 'css' })
      await visits(second)
      // An error instead of the page.
      rmSync(join(site, 'index.html'))
      await visits(second)
      // The release that had arrived without its script, now complete.
      release(last)
      await visits(last)
      // Something of the site that is not the app. For a bare picture Chrome asks for a favicon, which nobody has.
      await phone.context.route('**/favicon.ico', (route) => route.fulfill({ status: 204 }))
      await phone.page.goto(`${start}icon.svg`)
      await visit(last, { offline: true })
    } finally {
      await updating.close()
      rmSync(site, { recursive: true, force: true })
    }
  })
  step('opens offline', async () => {
    await page.evaluate(() => navigator.serviceWorker.ready)
    await context.setOffline(true)
    await page.reload()
    await button('Підключити самокат').waitFor()
    await context.setOffline(false)
  })
  step('explains a device that is not a scooter', async () => {
    await page.evaluate(() => (window.fakeScooter.foreign = true))
    await button('Підключити самокат').click()
    await page.getByText('знайомого сервісу на ньому немає').waitFor()
    await shot('4-foreign-device')
  })
  stepApart('says that Bluetooth is off, and nothing when the rider closes the list', async () => {
    const off = await open()
    const alert = off.page.getByRole('alert')
    await off.page.evaluate(() => (window.fakeScooter.refusal = 'Bluetooth adapter not available.'))
    await off.page.getByRole('button', { name: 'Підключити самокат' }).click()
    await alert.getByText('Bluetooth adapter not available.').waitFor()
    await off.page.evaluate(() => (window.fakeScooter.refusal = 'User cancelled the requestDevice() chooser.'))
    await off.page.getByRole('button', { name: 'Підключити самокат' }).click()
    await alert.waitFor({ state: 'detached' })
  })
  stepApart('notices silence, a stopped stream and a dropped link', async () => {
    const quiet = await open({}, { fakeClock: true })
    const connect = quiet.page.getByRole('button', { name: 'Підключити самокат' })
    const mute = (value) => quiet.page.evaluate((v) => (window.fakeScooter.mute = v), value)
    const says = (text) => quiet.page.getByRole('banner').getByText(text).waitFor()
    await mute(true)
    await connect.click()
    await quiet.page.clock.runFor(2000)
    await says('Підключено, слухаємо дані')
    await quiet.page.clock.runFor(11_000)
    await says('Підключено, але самокат мовчить')
    await mute(false)
    await quiet.page.clock.runFor(1000)
    await says('Підключено, протокол підходить')
    await mute(true)
    await quiet.page.clock.runFor(11_000)
    await says('Підключено, але дані зупинилися')
    await quiet.page.getByRole('button', { name: "Від'єднати" }).click()
    await quiet.page.getByRole('button', { name: 'На початок' }).click()
    await connect.click()
    await quiet.page.clock.runFor(2000)
    await says('Підключено, слухаємо дані')
    await quiet.page.evaluate(() => window.fakeScooter.drop())
    await quiet.page.getByRole('alert').getByText("розірвав з'єднання").waitFor()
  })
  step('blocks requests to other sites', async () => {
    const policy = page.locator('meta[http-equiv="Content-Security-Policy"]')
    assert.match(await policy.getAttribute('content'), /default-src 'self'/)
  })
  stepApart('fits a narrow dark screen', async () => {
    const small = await open({ viewport: { width: 360, height: 780 }, colorScheme: 'dark' })
    const fits = async (name) => {
      await small.page.screenshot({ path: `${SHOTS}/${name}.png` })
      assert.equal(await small.page.evaluate(() => document.documentElement.scrollWidth), 360)
    }
    await small.page.getByText(/^Версія від /).waitFor()
    await fits('5-dark-home')
    // This button is at the bottom, and the next screen has to start from its top all the same.
    await small.page.getByRole('button', { name: 'Спробувати без самоката' }).click()
    await small.page.getByText('Демо: це вигаданий самокат').waitFor()
    assert.equal(await small.page.evaluate(() => scrollY), 0)
    await small.page.waitForTimeout(600)
    await fits('6-dark-demo')
    await small.page.getByRole('button', { name: 'Дисплей' }).click()
    await fits('9-dark-display')
    // The narrowest phones in use, with every value at its longest.
    const { page } = await open({ viewport: { width: 320, height: 640 } })
    await page.evaluate((report) => Object.assign(window.fakeScooter, { report, gear: 1 }), CHARGED_66)
    await page.getByRole('button', { name: 'Підключити самокат' }).click()
    await page.getByRole('button', { name: 'Передача 1, зчитано' }).waitFor()
    await page.evaluate((report) => (window.fakeScooter.report = report), {
      ...CHARGED_66,
      gears: { 1: '55 71 00 01 00 64 78 82 55 55 14 64 0F 0F 30 48 00 00 24 3E' },
    })
    await page.getByRole('button', { name: 'Дисплей' }).click()
    await page.getByText('60 → 72').waitFor()
    assert.deepEqual(await page.locator('.factory .changed').allTextContents(), ['60 → 72', '10.0 → 12.0', '30 → 100', '110 → 130'])
    for (const width of [320, 280]) {
      await page.setViewportSize({ width, height: 640 })
      for (const name of ['Дисплей', 'Діагностика', 'Налаштування']) {
        await page.getByRole('navigation').getByRole('button', { name }).click()
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `${name} at ${width}`)
        const nav = await page.locator('nav').evaluate((bar) => bar.scrollWidth <= bar.clientWidth)
        assert.ok(nav, `the tabs fit with ${name} open at ${width}`)
      }
    }
  })
  await Promise.all([work(inOrder), work(apart), work(apart), work(apart)])
  assert.deepEqual(problems, [], 'errors in the browser console')
  console.log(`Screenshots: ${SHOTS}`)
} finally {
  await browser.close()
  await server.close()
}
