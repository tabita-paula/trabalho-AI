// E2E sanity script: run after `pnpm build`. Starts the asset-aware Vite preview and checks one
// complete local fashion round. It is not part of the TypeScript/unit-test suite.
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'

const port = 4300 + Math.floor(Math.random() * 500)
const url = `http://127.0.0.1:${port}/`
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--config', 'scripts/manus-game-assets/vite.config.mjs', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' })
let browser
const errors = []
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
try {
  for (let i = 0; i < 60; i += 1) {
    try { if ((await fetch(url)).ok) break } catch {}
    await delay(250)
  }
  browser = await chromium.launch({ args: ['--ignore-gpu-blocklist'] })
  const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('pageerror', error => errors.push(String(error)))
  page.on('response', response => { if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${response.url()}`) })
  await page.goto(url)
  await page.waitForFunction(() => document.body.classList.contains('ready'), { timeout: 30000 })
  await page.waitForFunction(() => window.__game?.scene?.isLoaded, { timeout: 30000 })
  const first = await page.evaluate(() => window.__game.selection.look)
  await page.locator('.choice-card[data-category="look"]').click()
  const second = await page.evaluate(() => window.__game.selection.look)
  if (first === second) throw new Error('Selecting another main look did not change the outfit')
  const rating = await page.evaluate(() => window.__game.evaluate())
  if (rating.score < 40 || rating.score > 100 || !rating.feedback) throw new Error('Invalid local judging result')
  await page.locator('#walk').click()
  await page.waitForSelector('#result.visible', { timeout: 12000 })
  if (errors.length) throw new Error(errors.join('\n'))
  console.log(`smoke: PASS — 3D avatar ready; look changes; score ${rating.score}/100; feedback visible`)
} catch (error) {
  console.error(`smoke: FAIL — ${error?.message ?? error}`)
  process.exitCode = 1
} finally {
  await browser?.close().catch(() => {})
  server.kill('SIGTERM')
}
