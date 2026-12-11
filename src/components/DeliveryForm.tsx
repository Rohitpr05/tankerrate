import { useState, type FormEvent } from 'react'
import { addDays, rupees, todayIST } from '../lib/format'
import { perKl, validatePrice } from '../lib/pricing'
import { FormError, LocalityField, PriceField, SizeField } from './ui'

export interface DeliveryInput {
  locality_id: string
  tanker_litres: number
  price_inr: number
  delivered_on: string
  supplier_name: string | null
}

interface Props {
  initial?: Partial<DeliveryInput>
  action: string
  busyLabel: string
  onSubmit: (d: DeliveryInput) => Promise<string | null>
  onCancel?: () => void
}

export function DeliveryForm({ initial, action, busyLabel, onSubmit, onCancel }: Props) {
  const today = todayIST()
  const [locality, setLocality] = useState(initial?.locality_id ?? '')
  const [size, setSize] = useState(initial?.tanker_litres ?? 6000)
  const [price, setPrice] = useState(initial?.price_inr ? String(initial.price_inr) : '')
  const [date, setDate] = useState(initial?.delivered_on ?? today)
  const [supplier, setSupplier] = useState(initial?.supplier_name ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const invalid = validatePrice(Number(price), size)
    if (invalid) return setError(invalid)
    setBusy(true)
    setError(null)
    const failure = await onSubmit({
      locality_id: locality,
      tanker_litres: size,
      price_inr: Number(price),
      delivered_on: date,
      supplier_name: supplier.trim() || null,
    })
    setBusy(false)
    if (failure) setError(failure)
  }

  return (
    <form className="card" onSubmit={submit}>
      <LocalityField value={locality} onChange={setLocality} />
      <SizeField value={size} onChange={setSize} />
      <PriceField value={price} onChange={setPrice} />
      {price && <p className="hint">That’s {rupees(perKl(Number(price), size))} per 1,000 litres.</p>}
      <label className="field">
        <span>Delivery date</span>
        <input type="date" required value={date} max={today} min={addDays(today, -365)} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="field">
        <span>Supplier name <em>(optional)</em></span>
        <input value={supplier} maxLength={80} autoComplete="off" onChange={(e) => setSupplier(e.target.value)} />
        <small>Everything on this form is public. Your name and email are not.</small>
      </label>
      <FormError message={error} />
      <div className="row">
        <button className="btn" disabled={busy}>{busy ? busyLabel : action}</button>
        {onCancel && <button type="button" className="btn btn-quiet" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}
