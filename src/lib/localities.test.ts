import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { LOCALITIES } from './localities'

const migrations = readdirSync('migrations').map((f) => readFileSync(`migrations/${f}`, 'utf8')).join('\n')

it('matches the localities in the database', () => {
  const block = migrations.match(/insert into public\.localities \(id\) values([^;]+);/)![1]
  const ids = [...block.matchAll(/\('([^']+)'\)/g)].map((m) => m[1])
  expect(ids.sort()).toEqual(LOCALITIES.map((l) => l.id).sort())
})

it('seeds 150 rows in known localities', () => {
  const rows = [...readFileSync('seed.sql', 'utf8').matchAll(/^ {2}\('([^']+)', \d+/gm)].map((m) => m[1])
  expect(rows).toHaveLength(150)
  expect(new Set(rows).size).toBe(LOCALITIES.length)
})
