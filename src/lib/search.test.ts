import { describe, expect, it } from 'vitest'
import { search, snippetAround } from './search'
import type { Feature, Solution } from './types'

const feat = (o: Partial<Feature>): Feature => ({ id: 'f1', productId: 'p1', productName: 'Home Warranty', name: 'Agent Portal 3.0', summary: '', status: 'active', visibility: 'private', createdAt: 1, updatedAt: 1, ...o })
const sol = (o: Partial<Solution>): Solution => ({
  id: 's1', featureId: 'f1', visibility: 'private', section: 'General', title: 'Address search', quickNote: '', problem: '', requirements: '', solution: '',
  rationale: '', edgeCases: '', status: 'proposed', refs: [], createdAt: 1, updatedAt: 1, ...o,
})

describe('search', () => {
  it('returns nothing for an empty query', () => {
    expect(search('  ', [feat({})], [sol({})])).toEqual([])
  })
  it('matches case-insensitively and ranks title above body', () => {
    const hits = search('ADDRESS', [], [sol({ id: 'a', title: 'Other', rationale: 'uses address data' }), sol({ id: 'b', title: 'Address search' })])
    expect(hits).toHaveLength(2)
    expect(hits.find((h) => h.id === 'b')!.score).toBeGreaterThan(hits.find((h) => h.id === 'a')!.score)
  })
  it('requires every word to match', () => {
    expect(search('address unit', [], [sol({ title: 'Address search' })])).toHaveLength(0)
    expect(search('address unit', [], [sol({ title: 'Address search', edgeCases: 'unit is optional' })])).toHaveLength(1)
  })
  it('finds features by product name and solutions by link', () => {
    expect(search('warranty', [feat({})], [])).toHaveLength(1)
    expect(search('figma.com', [], [sol({ refs: [{ type: 'figma', label: 'figma', url: 'https://figma.com/file/x' }] })])[0].field).toBe('Links')
  })
  it('tells the user which field matched', () => {
    const h = search('opt-out', [], [sol({ rationale: 'Shows the opt-out cost' })])[0]
    expect(h.field).toBe('Rationale')
    expect(h.snippet).toContain('opt-out')
  })
  it('makes a short snippet with ellipses', () => {
    const long = 'a'.repeat(200) + ' needle ' + 'b'.repeat(200)
    const s = snippetAround(long, ['needle'])
    expect(s.startsWith('…') && s.endsWith('…') && s.includes('needle')).toBe(true)
    expect(s.length).toBeLessThan(200)
  })
})
