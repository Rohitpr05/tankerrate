export const TANKER_SIZES = [4000, 6000, 8000, 12000] as const
export const DAILY_LIMIT = 5
/** An area needs this many entries before it can be named cheapest or most expensive. */
export const MIN_FOR_RANKING = 3

export interface LocalityStat {
  locality_id: string
  median_per_kl: number
  min_per_kl: number
  max_per_kl: number
  entry_count: number
  sample_count: number
}

export type Tier = 'low' | 'mid' | 'high'

export const perKl = (price: number, litres: number) => (price * 1000) / litres

export function median(values: number[]): number | null {
  if (!values.length) return null
  const s = [...values].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** The typical area: the median of the area medians, so busy areas do not dominate. */
export const cityMedian = (stats: LocalityStat[]) => median(stats.map((s) => s.median_per_kl))

/** Green is at least 10% under the typical area, red more than 15% over it. */
export const thresholds = (city: number) => ({ low: city * 0.9, high: city * 1.15 })

export function tierOf(value: number, city: number): Tier {
  const t = thresholds(city)
  return value <= t.low ? 'low' : value > t.high ? 'high' : 'mid'
}

export function extremes(stats: LocalityStat[]) {
  const ranked = stats
    .filter((s) => s.entry_count >= MIN_FOR_RANKING)
    .sort((a, b) => a.median_per_kl - b.median_per_kl)
  if (ranked.length < 2) return null
  const cheapest = ranked[0]
  const dearest = ranked[ranked.length - 1]
  return { cheapest, dearest, gap: dearest.median_per_kl - cheapest.median_per_kl }
}

export function compare(price: number, litres: number, medianPerKl: number) {
  const paid = perKl(price, litres)
  const ratio = paid / medianPerKl
  const verdict = ratio > 1.05 ? 'above' : ratio < 0.95 ? 'below' : 'level'
  return { paid, ratio, verdict, difference: price - (medianPerKl * litres) / 1000 } as const
}

/** The same limits the database enforces, worded for the form. */
export function validatePrice(price: number, litres: number): string | null {
  if (!Number.isInteger(price) || price < 100 || price > 50000) return 'Enter a whole price from ₹100 to ₹50,000.'
  const rate = perKl(price, litres)
  if (rate < 20 || rate > 2000) return 'That price looks wrong for this tanker size. Check both and try again.'
  return null
}
