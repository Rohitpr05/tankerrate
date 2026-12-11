// Checks access rules through the Data API as two users and signed out. Local stack or preview only.
// Needs two existing, verified test users: CHECK_A, CHECK_B (emails) and CHECK_PASSWORD,
// plus AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY. See README.
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js'

const { CHECK_A, CHECK_B, CHECK_PASSWORD: password } = process.env
let failed = 0
const check = (name, ok, detail = '') => {
  if (!ok) failed++
  console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : JSON.stringify(detail))
}
const signIn = async (email) => {
  const c = createClientFromEnv()
  const { error } = await c.auth.signIn.email({ email, password })
  if (error) throw new Error(`${email}: ${error.message}`)
  return c
}
const anon = createClientFromEnv()
const a = await signIn(CHECK_A)
const b = await signIn(CHECK_B)
const row = { locality_id: 'kengeri', tanker_litres: 6000, price_inr: 900, supplier_name: 'Rules check' }
const t = (c) => c.from('deliveries')
const mine = async (c) => (await c.rpc('my_deliveries')).data ?? []

try {
  let r = await t(anon).select('id,price_per_kl').limit(1)
  check('signed out can read prices', !r.error && r.data.length === 1, r)
  r = await anon.rpc('locality_stats', { include_samples: true })
  check('signed out can read stats', !r.error && r.data.length > 0, r)
  r = await t(anon).select('owner_id').limit(1)
  check('owner_id is hidden from signed-out visitors', !!r.error, r)
  r = await t(a).select('owner_id').limit(1)
  check('owner_id is hidden from signed-in users', !!r.error, r)
  r = await t(anon).insert(row)
  check('signed out cannot insert', !!r.error, r)
  r = await anon.rpc('my_deliveries')
  check('signed out cannot call my_deliveries', !!r.error, r)

  r = await t(a).insert(row)
  check('A can insert', !r.error, r)
  const [entry] = await mine(a)
  check('rate is normalised to 150', Number(entry?.price_per_kl) === 150, entry)
  check('B does not see it as their own', (await mine(b)).length === 0)
  r = await t(b).update({ price_inr: 5000 }).eq('id', entry.id).select('id')
  check('B cannot edit it', !r.error && r.data.length === 0, r)
  r = await t(b).delete().eq('id', entry.id).select('id')
  check('B cannot delete it', !r.error && r.data.length === 0, r)
  r = await t(a).update({ price_inr: 1200 }).eq('id', entry.id).select('id,price_per_kl')
  check('A can edit it', r.data?.length === 1 && Number(r.data[0].price_per_kl) === 200, r)
  r = await t(a).update({ price_inr: 1200 }).eq('is_sample', true).select('id')
  check('A cannot edit sample rows', !r.error && r.data.length === 0, r)

  for (const [name, extra] of [
    ['set is_sample', { is_sample: true }],
    ['set owner_id', { owner_id: 'someone-else' }],
    ['backdate created_at', { created_at: '2020-01-01' }],
    ['use an odd tanker size', { tanker_litres: 5000 }],
    ['use an unknown locality', { locality_id: 'atlantis' }],
    ['use a future date', { delivered_on: '2099-01-01' }],
    ['use an implausible price', { price_inr: 100, tanker_litres: 12000 }],
  ]) {
    r = await t(a).insert({ ...row, ...extra })
    check(`A cannot ${name}`, !!r.error, r)
  }

  // Four more are allowed; send eight at once to prove parallel requests cannot beat the limit.
  const burst = await Promise.all(Array.from({ length: 8 }, () => t(a).insert(row)))
  check('limit holds under parallel inserts', burst.filter((x) => !x.error).length === 4, burst.map((x) => x.error?.message))
  const refused = burst.find((x) => x.error)
  check('limit error is recognisable', refused?.error.message.includes('DAILY_LIMIT_REACHED'), refused)
  check('A has exactly 5 entries', (await mine(a)).length === 5)
  r = await t(b).insert(row)
  check('B has a separate limit', !r.error, r)
} finally {
  for (const c of [a, b]) {
    const ids = (await mine(c)).filter((d) => d.supplier_name === 'Rules check').map((d) => d.id)
    if (ids.length) {
      const r = await t(c).delete().in('id', ids).select('id')
      check('owner can delete their entries', r.data?.length === ids.length, r)
    }
  }
}
console.log(failed ? `${failed} FAILED` : 'ALL PASSED')
process.exitCode = failed ? 1 : 0
