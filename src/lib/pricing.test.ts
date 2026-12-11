import { describe, expect, it } from 'vitest'
import { compare, extremes, median, perKl, tierOf, validatePrice, type LocalityStat } from './pricing'
import { rupees, todayIST } from './format'

const stat = (id: string, m: number, n = 3): LocalityStat => ({
  locality_id: id, median_per_kl: m, min_per_kl: m, max_per_kl: m, entry_count: n, sample_count: 0,
})

describe('pricing', () => {
  it('normalises to rupees per 1,000 litres', () => expect(perKl(900, 6000)).toBe(150))
  it('takes medians', () => {
    expect(median([])).toBeNull()
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 2, 3])).toBe(2.5)
  })
  it('tiers against the typical area', () => {
    expect(tierOf(90, 100)).toBe('low')
    expect(tierOf(100, 100)).toBe('mid')
    expect(tierOf(116, 100)).toBe('high')
  })
  it('ranks only areas with enough entries', () => {
    expect(extremes([stat('a', 100), stat('b', 900, 1)])).toBeNull()
    expect(extremes([stat('a', 100), stat('b', 180), stat('c', 900, 2)])?.gap).toBe(80)
  })
  it('compares a price with the median', () => {
    const c = compare(1440, 6000, 150)
    expect(c.ratio).toBeCloseTo(1.6)
    expect(c.verdict).toBe('above')
    expect(c.difference).toBe(540)
  })
  it('rejects implausible prices', () => {
    expect(validatePrice(900, 6000)).toBeNull()
    expect(validatePrice(100, 12000)).toMatch(/looks wrong/)
    expect(validatePrice(99.5, 6000)).toMatch(/whole price/)
  })
})

describe('format', () => {
  it('groups rupees the Indian way', () => expect(rupees(1234567)).toBe('₹12,34,567'))
  it('uses the India date', () => expect(todayIST(new Date('2026-01-01T20:00:00Z'))).toBe('2026-01-02'))
})
