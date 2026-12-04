import { itemById, type FashionTheme, type OutfitSelection, type WardrobeCategory } from './fashionData'

export type LookRating = { score: number; stars: number; matched: WardrobeCategory[]; feedback: string; title: string }

const WEIGHTS: Record<WardrobeCategory, number> = { look: 22, sapatos: 11, acessorio: 11, cabelo: 10 }

/** A deterministic, local-only judging rule: theme coherence matters more than any single item. */
export function evaluateLook(theme: FashionTheme, selection: OutfitSelection): LookRating {
  const categories = Object.keys(WEIGHTS) as WardrobeCategory[]
  const matched = categories.filter(category => itemById(selection[category]).tags.some(tag => theme.tags.includes(tag)))
  const selected = categories.map(category => itemById(selection[category]))
  const sharedStyle = selected.some((item, index) => selected.slice(index + 1).some(other => item.tags.some(tag => other.tags.includes(tag))))
  const themeHits = selected.filter(item => item.tags.some(tag => theme.tags.includes(tag))).length
  const paletteBonus = sharedStyle && themeHits >= 3 ? 6 : 0
  const score = Math.min(100, 40 + matched.reduce((sum, category) => sum + WEIGHTS[category], 0) + paletteBonus)
  const title = score >= 92 ? 'Ícone da passarela' : score >= 78 ? 'Look de capa' : score >= 62 ? 'Cheia de atitude' : 'Um começo fashion'
  const feedback = score >= 92
    ? 'Você traduziu o tema em cada detalhe. A passarela é sua!'
    : score >= 78
      ? 'Uma combinação marcante — mais um detalhe alinhado ao tema e seria inesquecível.'
      : score >= 62
        ? 'Tem personalidade! Experimente combinar mais peças com a proposta da rodada.'
        : 'Ousadia é tudo. Na próxima rodada, deixe o tema inspirar mais escolhas.'
  return { score, stars: score >= 90 ? 3 : score >= 72 ? 2 : score >= 52 ? 1 : 0, matched, feedback, title }
}

export function nextTheme(themes: FashionTheme[], previousId?: string, random = Math.random): FashionTheme {
  if (themes.length === 0) throw new Error('É preciso ter ao menos um tema para jogar.')
  const options = themes.length > 1 ? themes.filter(theme => theme.id !== previousId) : themes
  return options[Math.floor(random() * options.length)]
}
