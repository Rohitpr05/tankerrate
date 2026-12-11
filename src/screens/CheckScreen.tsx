import { useState, type FormEvent } from 'react'
import { Empty, ErrorState, FormError, Link, Loading, LocalityField, PriceField, SizeField } from '../components/ui'
import { count, litres, rupees } from '../lib/format'
import { localityName } from '../lib/localities'
import { compare, validatePrice } from '../lib/pricing'
import type { StatsState } from '../lib/useStats'

interface Query {
  locality: string
  size: number
  price: number
}

export function CheckScreen({ state, reload }: { state: StatsState; reload: () => void }) {
  const [locality, setLocality] = useState('')
  const [size, setSize] = useState(6000)
  const [price, setPrice] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState<Query | null>(null)

  function submit(e: FormEvent) {
    e.preventDefault()
    const invalid = validatePrice(Number(price), size)
    setError(invalid)
    setQuery(invalid ? null : { locality, size, price: Number(price) })
  }
  const change = <T,>(set: (v: T) => void) => (v: T) => {
    set(v)
    setQuery(null)
    setError(null)
  }

  return (
    <>
      <h1>Was I overcharged?</h1>
      <form className="card" onSubmit={submit}>
        <LocalityField value={locality} onChange={change(setLocality)} />
        <SizeField value={size} onChange={change(setSize)} />
        <PriceField value={price} onChange={change(setPrice)} />
        <FormError message={error} />
        <button className="btn">Compare my price</button>
      </form>
      <div aria-live="polite">{query && <Result query={query} state={state} reload={reload} />}</div>
    </>
  )
}

function Result({ query, state, reload }: { query: Query; state: StatsState; reload: () => void }) {
  if (state.status === 'loading') return <Loading label="Finding prices in your area…" />
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={reload} />

  const name = localityName(query.locality)
  const log = `/log?area=${query.locality}&size=${query.size}&price=${query.price}`
  const s = state.stats.find((x) => x.locality_id === query.locality)
  if (!s)
    return (
      <Empty title={`No ${name} entries in the last 30 days`}>
        <p>There’s nothing to compare with yet. Log your price so your neighbours can.</p>
        <Link className="btn" href={log}>Log this price</Link>
      </Empty>
    )

  const c = compare(query.price, query.size, s.median_per_kl)
  const off = rupees(Math.abs(c.difference))
  return (
    <section className={`verdict ${c.verdict}`}>
      <p className="headline">
        {c.verdict === 'level' ? `You paid about the ${name} median` : `You paid ${c.ratio.toFixed(c.ratio < 1 ? 2 : 1)}× the ${name} median`}
      </p>
      <p>
        {c.verdict === 'level'
          ? `Your price is within 5% of what others report.`
          : `That’s ${off} ${c.verdict === 'above' ? 'more' : 'less'} than the median rate for ${litres(query.size)}.`}
      </p>
      <dl>
        <div><dt>You paid</dt><dd>{rupees(c.paid)}</dd></div>
        <div><dt>{name} median</dt><dd>{rupees(s.median_per_kl)}</dd></div>
        <div><dt>Range</dt><dd>{rupees(s.min_per_kl)} to {rupees(s.max_per_kl)}</dd></div>
      </dl>
      <p className="hint">
        Per 1,000 litres, from {count(s.entry_count)} {s.entry_count === 1 ? 'entry' : 'entries'} in the last 30 days
        {s.sample_count ? `, ${count(s.sample_count)} of them sample data` : ''}.
        {s.entry_count < 3 ? ' That’s very few, so treat this as a rough guide.' : ''}
      </p>
      <Link className="btn btn-quiet" href={log}>Log this price</Link>
    </section>
  )
}
