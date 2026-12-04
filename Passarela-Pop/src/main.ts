import './styles/main.css'
import { Renderer } from './engine/renderer'
import { THEMES, DEFAULT_SELECTION, CATEGORY_LABELS, itemsFor, type OutfitSelection, type WardrobeCategory } from './game/fashionData'
import { evaluateLook, nextTheme } from './game/fashionRules'
import { FashionScene } from './game/fashionScene'
import './styles/loading.css'

const AVATAR_URL = '/manus-storage/public/game/sha256/a5ebc4a5ca562f5a752570eed4de000e4c3bbc91eb48e742b5c7ffe133462f3a.glb'
const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const ui = document.querySelector<HTMLElement>('#ui')!
const loadingScreen = document.querySelector<HTMLElement>('#loading-screen')!
const loadingStatus = document.querySelector<HTMLElement>('#loading-status')!
const retryButton = document.querySelector<HTMLButtonElement>('#loading-retry')!
const renderer = new Renderer(canvas, 'medium')
const stage = new FashionScene(renderer, canvas)
let selection: OutfitSelection = { ...DEFAULT_SELECTION }
let theme = nextTheme(THEMES)
let judging = false
let lastThemeId: string | undefined
let roundNumber = 1

ui.innerHTML = `
<header class="topbar"><a class="wordmark" href="#" aria-label="Passarela Pop início"><span class="brand-gem">✦</span> PASSARELA <b>POP</b></a><div class="round-chip"><i></i> RODADA DE MODA</div><span class="brand-gem" aria-hidden="true">✦</span></header>
<main class="layout"><section class="atelier panel"><div class="eyebrow"><span class="spark">✦</span> DESAFIO DE HOJE</div><div class="round-count">RODADA <b id="round">01</b></div><h1 id="theme-title"></h1><p id="theme-brief" class="brief"></p><div class="theme-pill"><i id="theme-dot"></i><span id="theme-color"></span></div>
<div class="divider"></div><div class="section-head"><div><div class="eyebrow">SEU CAMARIM</div><h2>Monte seu look</h2></div><span class="item-count">04 escolhas</span></div><div id="wardrobe" class="wardrobe"></div><button id="walk" class="primary-button" disabled><span>Levar à passarela</span><b>↗</b></button><p class="tiny-note">Seu estilo, suas regras. A nota acompanha o tema.</p></section>
<section class="stage-panel"><div class="stage-top"><div class="live-tag"><i></i> AO VIVO</div><div class="drag-hint">ARRASTE PARA GIRAR <span>↔</span></div></div><div class="stage-vignette"></div><div class="stage-caption"><span>PASSARELA POP</span><b id="stage-label">PRÉVIA DO LOOK</b></div><div id="result" class="result-card" aria-live="polite"></div><div class="stage-controls"><span>✦ <b>LOOK DO DIA</b></span><span>DESFILE <b>01</b> / 01</span></div></section></main>
<div id="toast" class="toast" role="status"></div>
<footer class="footer"><span>PASSARELA POP <b>·</b> VISTA-SE PARA BRILHAR</span><span>JOGO LOCAL <b>·</b> SEM CONTAS, SEM PRESSA</span></footer>`

function renderTheme(): void {
  document.querySelector('#theme-title')!.textContent = theme.name
  document.querySelector('#theme-brief')!.textContent = theme.brief
  document.querySelector('#theme-color')!.textContent = theme.colorName.toUpperCase()
  ;(document.querySelector('#theme-dot') as HTMLElement).style.background = theme.color
  stage.setTheme(theme)
}
function renderWardrobe(): void {
  const root = document.querySelector<HTMLElement>('#wardrobe')!
  root.innerHTML = (['look', 'sapatos', 'acessorio', 'cabelo'] as WardrobeCategory[]).map(category => {
    const options = itemsFor(category)
    const chosen = options.find(item => item.id === selection[category])!
    const index = options.indexOf(chosen)
    return `<div class="wardrobe-row"><div class="row-meta"><span>${CATEGORY_LABELS[category]}</span><span class="row-index">${String(index + 1).padStart(2,'0')} <i>/ ${String(options.length).padStart(2,'0')}</i></span></div><div class="choice"><button class="stepper" data-step="-1" data-category="${category}" aria-label="Anterior">‹</button><button class="choice-card" data-category="${category}" aria-label="Próxima opção"><span class="swatch" style="--swatch:${chosen.color}"></span><span class="choice-copy"><b>${chosen.name}</b><small>${chosen.description}</small></span><span class="choice-next">⌄</span></button><button class="stepper" data-step="1" data-category="${category}" aria-label="Próximo">›</button></div></div>`
  }).join('')
  stage.setOutfit(selection)
}

ui.addEventListener('click', event => {
  const target = (event.target as HTMLElement).closest<HTMLElement>('[data-category], #walk')
  if (!target) return
  if (target.id === 'walk') {
    if (judging) return
    judging = true
    target.setAttribute('disabled', 'true')
    document.querySelector('#stage-label')!.textContent = 'DESFILE EM ANDAMENTO'
    stage.startRunway(() => {
      const rating = evaluateLook(theme, selection)
      document.querySelector('#stage-label')!.textContent = 'RESULTADO DO JÚRI'
      const card = document.querySelector<HTMLElement>('#result')!
      card.innerHTML = `<div class="result-top"><span>NOTA DO JÚRI</span><b>${rating.stars ? '★'.repeat(rating.stars) : '☆'}<i>${rating.stars}/3</i></b></div><strong>${rating.score}<small>/100</small></strong><h3>${rating.title}</h3><p>${rating.feedback}</p><button class="again-button" id="again">Novo tema <span>↗</span></button>`
      card.classList.add('visible')
      target.innerHTML = '<span>Montar outro look</span><b>↗</b>'
      target.removeAttribute('disabled')
      judging = false
      document.querySelector('#again')?.addEventListener('click', () => {
        lastThemeId = theme.id
        theme = nextTheme(THEMES, lastThemeId)
        roundNumber += 1
        document.querySelector('#result')!.classList.remove('visible')
        document.querySelector('#stage-label')!.textContent = 'PRÉVIA DO LOOK'
        document.querySelector('#round')!.textContent = String(roundNumber).padStart(2, '0')
        renderTheme()
        selection = { ...DEFAULT_SELECTION }
        renderWardrobe()
        stage.returnToSalon()
      })
    })
    return
  }
  const category = target.dataset.category as WardrobeCategory
  const options = itemsFor(category)
  const current = options.findIndex(item => item.id === selection[category])
  const step = Number(target.dataset.step ?? 1)
  selection = { ...selection, [category]: options[(current + step + options.length) % options.length].id }
  renderWardrobe()
})

renderTheme()
renderWardrobe()
const resize = () => { renderer.resize(); stage.camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight); stage.camera.updateProjectionMatrix() }
window.addEventListener('resize', resize)
let previous = performance.now()
function frame(now: number): void { stage.render((now - previous) / 1000); previous = now; requestAnimationFrame(frame) }

async function boot(): Promise<void> {
  retryButton.hidden = true
  loadingStatus.textContent = 'Preparando a passarela…'
  try {
    await stage.loadAvatar(AVATAR_URL)
    document.querySelector<HTMLButtonElement>('#walk')?.removeAttribute('disabled')
    document.body.classList.add('ready')
    loadingScreen.hidden = true
    requestAnimationFrame(frame)
    if (import.meta.env.DEV) {
      const [{ registerGameTuning }, { tuning }] = await Promise.all([import('../scripts/manus-tuning/adapter.js'), import('./game/tuning')])
      await registerGameTuning(tuning)
    }
  } catch (error) {
    console.error(error)
    loadingStatus.textContent = 'Não foi possível carregar o avatar. Verifique a conexão e tente novamente.'
    retryButton.hidden = false
  }
}
retryButton.addEventListener('click', () => { void boot() })
;(window as unknown as { __game: unknown }).__game = { scene: stage, get selection() { return selection }, get theme() { return theme }, evaluate: () => evaluateLook(theme, selection) }
void boot()
