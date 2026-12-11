import { useState } from 'react'
import { AuthForm } from '../components/AuthForm'
import { DeliveryForm, type DeliveryInput } from '../components/DeliveryForm'
import { Link, Loading } from '../components/ui'
import { useAuth } from '../lib/auth'
import { backend } from '../lib/backend'
import { dataError } from '../lib/errors'
import { rupees } from '../lib/format'
import { LOCALITIES, localityName } from '../lib/localities'
import { DAILY_LIMIT, perKl, TANKER_SIZES } from '../lib/pricing'

export function LogScreen({ params, onSaved }: { params: URLSearchParams; onSaved: () => void }) {
  const { user, status } = useAuth()
  const [saved, setSaved] = useState<DeliveryInput | null>(null)

  if (status === 'checking') return <Loading label="Checking sign-in…" />

  const size = Number(params.get('size'))
  const initial = {
    locality_id: LOCALITIES.find((l) => l.id === params.get('area'))?.id,
    tanker_litres: TANKER_SIZES.find((s) => s === size),
    price_inr: Number(params.get('price')) || undefined,
  }

  async function save(d: DeliveryInput) {
    try {
      const { error } = await backend().from('deliveries').insert(d)
      if (error) return dataError(error)
      setSaved(d)
      onSaved()
      return null
    } catch (e) {
      console.error(e)
      return dataError(e as Error)
    }
  }

  return (
    <>
      <h1>Log a delivery</h1>
      {!user ? (
        <AuthForm reason="Anyone can see prices. Adding one needs an account, which keeps spam out." />
      ) : saved ? (
        <div className="card" role="status">
          <h2>Delivery logged</h2>
          <p>{localityName(saved.locality_id)}: {rupees(perKl(saved.price_inr, saved.tanker_litres))} per 1,000 litres.</p>
          <div className="row">
            <button className="btn" onClick={() => setSaved(null)}>Log another</button>
            <Link className="btn btn-quiet" href="/mine">My entries</Link>
          </div>
        </div>
      ) : (
        <>
          <DeliveryForm initial={initial} action="Log delivery" busyLabel="Saving…" onSubmit={save} />
          <p className="hint">You can log up to {DAILY_LIMIT} deliveries a day.</p>
        </>
      )}
    </>
  )
}
