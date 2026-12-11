import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { backend } from '../lib/backend'
import { authError } from '../lib/errors'
import { FormError } from './ui'

type Mode = 'in' | 'up' | 'forgot'

const COPY = {
  in: { title: 'Sign in', action: 'Sign in', busy: 'Signing in…' },
  up: { title: 'Create an account', action: 'Create account', busy: 'Creating account…' },
  forgot: { title: 'Reset your password', action: 'Email me a link', busy: 'Sending…' },
}

export function AuthForm({ reason }: { reason: string }) {
  const { refresh } = useAuth()
  const [mode, setMode] = useState<Mode>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<string | null>(null)

  const go = (m: Mode) => {
    setMode(m)
    setError(null)
    setSent(null)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const auth = backend().auth
      if (mode === 'forgot') {
        const r = await auth.requestPasswordReset({ email, redirectTo: `${location.origin}/reset` })
        if (r.error) return setError(authError(r.error))
        return setSent(`If ${email} has an account, a reset link is on its way.`)
      }
      if (mode === 'up') {
        const r = await auth.signUp.email({ email, password, name: email.split('@')[0], callbackURL: `${location.origin}/log` })
        if (r.error) return setError(authError(r.error))
        if (!r.data?.session) return setSent(`We’ve sent a link to ${email}. Open it to confirm your account, then sign in.`)
      } else {
        const r = await auth.signIn.email({ email, password })
        if (r.error) return setError(authError(r.error))
      }
      await refresh()
    } catch (err) {
      console.error(err)
      setError(authError(err as Error))
    } finally {
      setBusy(false)
    }
  }

  if (sent)
    return (
      <div className="card">
        <h2>Check your email</h2>
        <p role="status">{sent}</p>
        <button className="btn btn-quiet" onClick={() => go('in')}>Back to sign in</button>
      </div>
    )

  return (
    <form className="card" onSubmit={submit}>
      <h2>{COPY[mode].title}</h2>
      <p className="muted">{reason}</p>
      <label className="field">
        <span>Email</span>
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value.trim())} />
      </label>
      {mode !== 'forgot' && (
        <label className="field">
          <span>Password</span>
          <input type="password" required minLength={8} maxLength={128}
            autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
            value={password} onChange={(e) => setPassword(e.target.value)} />
          {mode === 'up' && <small>At least 8 characters.</small>}
        </label>
      )}
      <FormError message={error} />
      <button className="btn" disabled={busy}>{busy ? COPY[mode].busy : COPY[mode].action}</button>
      <div className="row">
        <button type="button" className="text-btn" onClick={() => go(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? 'Create an account' : 'I have an account'}
        </button>
        {mode === 'in' && <button type="button" className="text-btn" onClick={() => go('forgot')}>Forgot password?</button>}
      </div>
    </form>
  )
}
