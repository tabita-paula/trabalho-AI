// Smoke test HTTP for the static, non-playable Passarela Pop showcase.
// Run `pnpm build` first. This check starts Vite Preview and never opens a browser.
import { spawn } from 'node:child_process'

const port = 4300 + Math.floor(Math.random() * 500)
const base = `http://127.0.0.1:${port}/`
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--config', 'scripts/manus-game-assets/vite.config.mjs', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' })
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
try {
  let response
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      response = await fetch(base)
      if (response.ok) break
    } catch {}
    await delay(250)
  }
  if (!response?.ok) throw new Error(`Preview did not become ready: HTTP ${response?.status ?? 'unavailable'}`)
  const html = await response.text()
  for (const text of ['Passarela Pop', 'PRÉVIA VISUAL', 'NÃO JOGÁVEL', 'Noite de gala', 'Não há controles funcionais']) {
    if (!html.toLowerCase().includes(text.toLowerCase())) throw new Error(`Static page is missing: ${text}`)
  }
  if (/<script\b|<button\b|role=["']button/i.test(html)) throw new Error('The showcase unexpectedly contains scripts or interactive controls')

  const stylesheet = html.match(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+\.css)["']/i)?.[1]
  const image = html.match(/<img\b[^>]*src=["']([^"']+)["']/i)?.[1]
  if (!stylesheet || !image) throw new Error('Static stylesheet or showcase image is missing')
  const [cssResponse, imageResponse] = await Promise.all([
    fetch(new URL(stylesheet, base)),
    fetch(new URL(image, base)),
  ])
  if (!cssResponse.ok) throw new Error(`Stylesheet returned HTTP ${cssResponse.status}`)
  if (!imageResponse.ok) throw new Error(`Showcase image returned HTTP ${imageResponse.status}`)
  if (!imageResponse.headers.get('content-type')?.includes('image/')) throw new Error('Showcase image has an unexpected content type')
  console.log('static smoke: PASS — page, stylesheet and image are served; no gameplay scripts or controls')
} catch (error) {
  console.error(`static smoke: FAIL — ${error?.message ?? error}`)
  process.exitCode = 1
} finally {
  server.kill('SIGTERM')
}
