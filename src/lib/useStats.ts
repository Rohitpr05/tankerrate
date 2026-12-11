import { useCallback, useEffect, useRef, useState } from 'react'
import { backend } from './backend'
import { dataError } from './errors'
import type { LocalityStat } from './pricing'

export type StatsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; stats: LocalityStat[]; total: number }

export function useStats(includeSamples: boolean) {
  const [state, setState] = useState<StatsState>({ status: 'loading' })
  const request = useRef(0)

  const load = useCallback(async () => {
    const id = ++request.current
    setState({ status: 'loading' })
    try {
      let total = backend().from('deliveries').select('id', { count: 'exact', head: true })
      if (!includeSamples) total = total.eq('is_sample', false)
      const [stats, totals] = await Promise.all([
        backend().rpc('locality_stats', { include_samples: includeSamples }),
        total,
      ])
      if (id !== request.current) return
      const error = stats.error ?? totals.error
      if (error) return setState({ status: 'error', message: dataError(error) })
      setState({ status: 'ready', stats: (stats.data ?? []) as LocalityStat[], total: totals.count ?? 0 })
    } catch (e) {
      console.error(e)
      if (id === request.current) setState({ status: 'error', message: dataError(e as Error) })
    }
  }, [includeSamples])

  useEffect(() => void load(), [load])
  return { state, reload: load }
}
