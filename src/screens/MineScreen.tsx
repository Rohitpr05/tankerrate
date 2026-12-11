import { useCallback, useEffect, useState } from 'react'
import { AuthForm } from '../components/AuthForm'
import { DeliveryForm, type DeliveryInput } from '../components/DeliveryForm'
import { Empty, ErrorState, FormError, Link, Loading } from '../components/ui'
import { useAuth } from '../lib/auth'
import { backend } from '../lib/backend'
import { dataError } from '../lib/errors'
import { litres, rupees, shortDate } from '../lib/format'
import { localityName } from '../lib/localities'

type Entry = DeliveryInput & { id: number; price_per_kl: number }
type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; entries: Entry[] }

export function MineScreen({ onChanged }: { onChanged: () => void }) {
  const { user, status, signOut } = useAuth()
  const [signOutError, setSignOutError] = useState(false)
  if (status === 'checking') return <Loading label="Checking sign-in…" />
  return (
    <>
      <h1>My entries</h1>
      {user ? (
        <>
          <p className="account">
            <span>{user.email}</span>
            <button className="text-btn" onClick={async () => setSignOutError(!(await signOut()))}>Sign out</button>
          </p>
          <Entries onChanged={onChanged} />
        </>
      ) : (
        <AuthForm reason="Sign in to see, edit or delete the deliveries you logged." />
      )}
      <FormError message={signOutError ? 'We couldn’t sign you out fully. Check your connection and try again.' : null} />
    </>
  )
}

function Entries({ onChanged }: { onChanged: () => void }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [editing, setEditing] = useState<number | null>(null)
  const [confirming, setConfirming] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      const { data, error } = await backend().rpc('my_deliveries')
      setState(error ? { status: 'error', message: dataError(error) } : { status: 'ready', entries: (data ?? []) as Entry[] })
    } catch (e) {
      console.error(e)
      setState({ status: 'error', message: dataError(e as Error) })
    }
  }, [])
  useEffect(() => void load(), [load])

  // An update or delete that row level security filters out returns no rows and no error.
  async function change(run: () => PromiseLike<{ data: unknown[] | null; error: unknown }>) {
    try {
      const { data, error } = await run()
      if (error) return dataError(error as Error)
      if (!data?.length) return 'That entry no longer exists, or it isn’t yours to change.'
      setEditing(null)
      setConfirming(null)
      onChanged()
      await load()
      return null
    } catch (e) {
      console.error(e)
      return dataError(e as Error)
    }
  }

  async function remove(id: number) {
    setBusy(true)
    setError(await change(() => backend().from('deliveries').delete().eq('id', id).select('id')))
    setBusy(false)
  }

  if (state.status === 'loading') return <Loading label="Loading your entries…" />
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={load} />
  if (!state.entries.length)
    return (
      <Empty title="You haven’t logged a delivery yet">
        <Link className="btn" href="/log">Log a delivery</Link>
      </Empty>
    )

  return (
    <>
      <FormError message={error} />
      <ul className="entries">
        {state.entries.map((e) =>
          editing === e.id ? (
            <li key={e.id}>
              <DeliveryForm initial={e} action="Save changes" busyLabel="Saving…" onCancel={() => setEditing(null)}
                onSubmit={(d) => change(() => backend().from('deliveries').update(d).eq('id', e.id).select('id'))} />
            </li>
          ) : (
            <li key={e.id} className="card entry">
              <div className="entry-top">
                <strong>{localityName(e.locality_id)}</strong>
                <b>{rupees(e.price_inr)}</b>
              </div>
              <p className="muted">
                {litres(e.tanker_litres)}, {rupees(e.price_per_kl)} per 1,000 L, {shortDate(e.delivered_on)}
                {e.supplier_name ? `, ${e.supplier_name}` : ''}
              </p>
              {confirming === e.id ? (
                <div className="row">
                  <span>Delete this entry for good?</span>
                  <button className="btn btn-danger" disabled={busy} onClick={() => remove(e.id)}>{busy ? 'Deleting…' : 'Delete'}</button>
                  <button className="btn btn-quiet" disabled={busy} onClick={() => setConfirming(null)}>Keep</button>
                </div>
              ) : (
                <div className="row">
                  <button className="text-btn" onClick={() => setEditing(e.id)}>Edit</button>
                  <button className="text-btn" onClick={() => setConfirming(e.id)}>Delete</button>
                </div>
              )}
            </li>
          ),
        )}
      </ul>
    </>
  )
}
