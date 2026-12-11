import { lazy, Suspense } from 'react'
import { Empty, ErrorState, Link, Loading } from '../components/ui'
import { count, rupees } from '../lib/format'
import { localityName } from '../lib/localities'
import { cityMedian, extremes, MIN_FOR_RANKING, thresholds, tierOf } from '../lib/pricing'
import type { StatsState } from '../lib/useStats'

const RateMap = lazy(() => import('../components/RateMap'))

export function MapScreen({ state, reload }: { state: StatsState; reload: () => void }) {
  if (state.status === 'loading') return <Loading label="Loading prices…" />
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={reload} />

  const { stats, total } = state
  const city = cityMedian(stats)
  const ends = extremes(stats)
  const t = city ? thresholds(city) : null
  const sorted = [...stats].sort((a, b) => a.median_per_kl - b.median_per_kl)

  return (
    <>
      <h1 className="sr-only">Tanker prices across Bengaluru</h1>
      <dl className="strip">
        <div>
          <dt>Cheapest area</dt>
          <dd>{ends ? localityName(ends.cheapest.locality_id) : '–'}</dd>
          {ends && <dd className="sub">{rupees(ends.cheapest.median_per_kl)} per 1,000 L</dd>}
        </div>
        <div>
          <dt>Most expensive</dt>
          <dd>{ends ? localityName(ends.dearest.locality_id) : '–'}</dd>
          {ends && <dd className="sub">{rupees(ends.dearest.median_per_kl)} per 1,000 L</dd>}
        </div>
        <div>
          <dt>Gap</dt>
          <dd>{ends ? rupees(ends.gap) : '–'}</dd>
          {ends && <dd className="sub">per 1,000 L</dd>}
        </div>
        <div>
          <dt>Total entries</dt>
          <dd>{count(total)}</dd>
          <dd className="sub">all time</dd>
        </div>
      </dl>
      {!ends && stats.length > 0 && (
        <p className="hint">Areas are ranked once two of them have at least {MIN_FOR_RANKING} entries in the last 30 days.</p>
      )}

      <Suspense fallback={<div className="map map-loading"><Loading label="Loading map…" /></div>}>
        <RateMap stats={stats} city={city ?? 0} />
      </Suspense>

      {t ? (
        <ul className="legend" aria-label="Map colours, rupees per 1,000 litres">
          <li><i className="dot low" />{rupees(t.low)} or less</li>
          <li><i className="dot mid" />up to {rupees(t.high)}</li>
          <li><i className="dot high" />above {rupees(t.high)}</li>
          <li><i className="dot none" />no entries</li>
        </ul>
      ) : null}
      <p className="hint">Median price per 1,000 litres over the last 30 days. Colours compare each area with the typical area.</p>

      {stats.length === 0 ? (
        <Empty title="No entries in the last 30 days">
          <p>Had a tanker delivered recently? Yours can be the first price here.</p>
          <Link className="btn" href="/log">Log a delivery</Link>
        </Empty>
      ) : (
        <section>
          <h2>All areas, cheapest first</h2>
          <ul className="areas">
            {sorted.map((s) => (
              <li key={s.locality_id}>
                <i className={`dot ${tierOf(s.median_per_kl, city!)}`} />
                <span className="area-name">
                  {localityName(s.locality_id)}
                  <small>{count(s.entry_count)} {s.entry_count === 1 ? 'entry' : 'entries'}, {rupees(s.min_per_kl)} to {rupees(s.max_per_kl)}</small>
                </span>
                <b>{rupees(s.median_per_kl)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
