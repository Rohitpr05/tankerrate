import type { AnchorHTMLAttributes, ReactNode } from 'react'
import { navigate } from '../lib/useRoute'
import { LOCALITIES } from '../lib/localities'
import { TANKER_SIZES } from '../lib/pricing'
import { litres } from '../lib/format'

export function Link({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return (
    <a
      {...rest}
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        navigate(href)
      }}
    />
  )
}

export const Loading = ({ label }: { label: string }) => (
  <p className="state" role="status">
    <span className="spinner" aria-hidden="true" /> {label}
  </p>
)

export const ErrorState = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div className="state state-error" role="alert">
    <p>{message}</p>
    <button className="btn btn-quiet" onClick={onRetry}>Try again</button>
  </div>
)

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="state">
    <p className="state-title">{title}</p>
    {children}
  </div>
)

export const FormError = ({ message }: { message: string | null }) =>
  message ? <p className="form-error" role="alert">{message}</p> : null

export function LocalityField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="field">
      <span>Locality</span>
      <select required value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>Choose your area</option>
        {LOCALITIES.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select>
    </label>
  )
}

export function SizeField({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <fieldset className="field sizes">
      <legend>Tanker size</legend>
      <div>
        {TANKER_SIZES.map((s) => (
          <label key={s}>
            <input type="radio" name="size" checked={value === s} onChange={() => onChange(s)} />
            <span>{litres(s)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function PriceField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="field">
      <span>Price paid</span>
      <span className="prefixed">
        <span aria-hidden="true">₹</span>
        <input required inputMode="numeric" autoComplete="off" placeholder="900" value={value}
          aria-label="Price paid in rupees" maxLength={5}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))} />
      </span>
    </label>
  )
}
