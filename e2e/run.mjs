// Checks the built site in a real Chrome against a fake scooter. Run `npm run build` first.
import assert from 'node:assert/strict'
import { existsSync, globSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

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

async function open(options, { fakeClock = false } = {}) {
  const context = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 412, height: 892 }, ...options })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
  if (fakeClock) await page.clock.install()
  await page.addInitScript({ path: 'e2e/fake-bluetooth.js' })
  await page.goto(url)
  return { context, page }
}

async function step(name, run) {
  await run()
  console.log(`ok  ${name}`)
}

try {
  const { context, page } = await open({ permissions: ['clipboard-read', 'clipboard-write'] })
  const button = (name) => page.getByRole('button', { name })
  const shot = (name) => page.screenshot({ path: `${SHOTS}/${name}.png` })

  await step('connects and recognizes the protocol', async () => {
    await shot('1-home')
    await button('Підключити самокат').click()
    await page.getByText('Підключено, протокол підходить').waitFor()
  })
  await step('collects gears as the rider switches them', async () => {
    await button('Передача 2, зчитано').waitFor()
    await page.evaluate(() => (window.fakeScooter.gear = 3))
    await button('Передача 3, зчитано').waitFor()
    await page.getByText('65 %').waitFor()
    await page.waitForTimeout(400)
    await shot('2-settings')
  })
  await step('saves a backup with both gears', async () => {
    const [download] = await Promise.all([page.waitForEvent('download'), button('Зберегти бекап').click()])
    const backup = JSON.parse(readFileSync(await download.path(), 'utf8'))
    assert.deepEqual(Object.keys(backup.raw.gears), ['2', '3'])
  })
  await step('copies a report without the scooter number', async () => {
    await button('Діагностика').click()
    await button('Скопіювати звіт').click()
    await page.getByText('Звіт скопійовано').waitFor()
    const report = await page.evaluate(() => navigator.clipboard.readText())
    assert.match(report, /verdict: ok/)
    assert.doesNotMatch(report, /FAKE0001/)
    await shot('3-diagnostics')
  })
  await step('sends the scooter only the greeting', async () => {
    const written = await page.evaluate(() => window.fakeScooter.written)
    assert.deepEqual([...new Set(written)], [GREETING])
  })
  await step('keeps the data on screen when the link drops', async () => {
    await page.evaluate(() => window.fakeScooter.drop())
    await page.getByText("Від'єднано, дані станом на").waitFor()
  })
  await step('opens offline', async () => {
    await page.evaluate(() => navigator.serviceWorker.ready)
    await context.setOffline(true)
    await page.reload()
    await button('Підключити самокат').waitFor()
    await context.setOffline(false)
  })
  await step('explains a device that is not a scooter', async () => {
    await page.evaluate(() => (window.fakeScooter.foreign = true))
    await button('Підключити самокат').click()
    await page.getByText('знайомого сервісу на ньому немає').waitFor()
    await shot('4-foreign-device')
  })
  await step('says that Bluetooth is off, and nothing when the rider closes the list', async () => {
    const off = await open()
    const alert = off.page.getByRole('alert')
    await off.page.evaluate(() => (window.fakeScooter.refusal = 'Bluetooth adapter not available.'))
    await off.page.getByRole('button', { name: 'Підключити самокат' }).click()
    await alert.getByText('Bluetooth adapter not available.').waitFor()
    await off.page.evaluate(() => (window.fakeScooter.refusal = 'User cancelled the requestDevice() chooser.'))
    await off.page.getByRole('button', { name: 'Підключити самокат' }).click()
    await alert.waitFor({ state: 'detached' })
  })
  await step('notices silence, a stopped stream and a dropped link', async () => {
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
  await step('blocks requests to other sites', async () => {
    const policy = page.locator('meta[http-equiv="Content-Security-Policy"]')
    assert.match(await policy.getAttribute('content'), /default-src 'self'/)
  })
  await step('fits a narrow dark screen', async () => {
    const small = await open({ viewport: { width: 360, height: 780 }, colorScheme: 'dark' })
    await small.page.getByRole('button', { name: 'Спробувати без самоката' }).click()
    await small.page.getByText('Демо: це вигаданий самокат').waitFor()
    await small.page.waitForTimeout(600)
    await small.page.screenshot({ path: `${SHOTS}/5-dark-demo.png` })
    assert.equal(await small.page.evaluate(() => document.documentElement.scrollWidth), 360)
  })
  assert.deepEqual(problems, [], 'errors in the browser console')
  console.log(`Screenshots: ${SHOTS}`)
} finally {
  await browser.close()
  await server.close()
}
