import { useState, type FormEvent } from 'react'
import { Empty, FormError, Link } from '../components/ui'
import { backend } from '../lib/backend'
import { authError } from '../lib/errors'

export function ResetScreen({ token }: { token: string | null }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (done) return <Empty title="Password changed"><Link className="btn" href="/mine">Sign in</Link></Empty>
  if (!token)
    return (
      <Empty title="This reset link isn’t valid">
        <p>Links expire after a while. Choose “Forgot password?” to get a new one.</p>
        <Link className="btn" href="/mine">Back to sign in</Link>
      </Empty>
    )

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const r = await backend().auth.resetPassword({ token: token!, newPassword: password })
      if (r.error) setError(authError(r.error))
      else setDone(true)
    } catch (err) {
      console.error(err)
      setError(authError(err as Error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1>Choose a new password</h1>
      <form className="card" onSubmit={submit}>
        <label className="field">
          <span>New password</span>
          <input type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <small>At least 8 characters.</small>
        </label>
        <FormError message={error} />
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
      </form>
    </>
  )
}
