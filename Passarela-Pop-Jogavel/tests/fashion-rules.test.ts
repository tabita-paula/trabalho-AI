import { describe, expect, it } from 'vitest'
import { DEFAULT_SELECTION, THEMES } from '../src/game/fashionData'
import { evaluateLook, nextTheme } from '../src/game/fashionRules'

describe('avaliação da passarela', () => {
  it('premia um conjunto coerente com o tema', () => {
    const gala = THEMES.find(theme => theme.id === 'gala-cosmica')!
    const rating = evaluateLook(gala, DEFAULT_SELECTION)
    expect(rating.score).toBeGreaterThanOrEqual(90)
    expect(rating.matched).toHaveLength(4)
    expect(rating.stars).toBe(3)
  })

  it('dá feedback válido a qualquer combinação do catálogo', () => {
    const beach = THEMES.find(theme => theme.id === 'praia-dourada')!
    const rating = evaluateLook(beach, DEFAULT_SELECTION)
    expect(rating.score).toBeGreaterThanOrEqual(40)
    expect(rating.score).toBeLessThanOrEqual(100)
    expect(rating.feedback.length).toBeGreaterThan(10)
  })

  it('escolhe outro tema quando há várias opções', () => {
    const theme = nextTheme(THEMES, 'gala-cosmica', () => 0)
    expect(theme.id).not.toBe('gala-cosmica')
  })

  it('aceita um catálogo com um único tema', () => {
    const only = THEMES.slice(0, 1)
    expect(nextTheme(only, only[0].id, () => 0)).toBe(only[0])
  })
})
