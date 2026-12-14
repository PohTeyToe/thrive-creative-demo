import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readReferrals, readReferralFile, toggleDraft, exportDrafts } from '../src/referralData.js'

const example = readFileSync(new URL('../src/sample-referrals.csv', import.meta.url), 'utf8')
const header = 'referral_id,client_code,service_code\n'
test('reviewers must confirm complete, unique referrals before export', () => {
  const rows = readReferrals(example)
  assert.equal(exportDrafts(rows, true), null)
  const checked = rows.map(toggleDraft)
  assert.deepEqual(
    checked.map((r) => r.confirmed),
    [true, false, false, false, true],
  )
  assert.equal(
    exportDrafts(checked, true),
    [
      'source,referral_id,client_code,service_code,service,status',
      'sample,R101,C204,MEAL,Meal delivery,confirmed',
      'sample,R104,C415,RIDE,Transport,confirmed',
    ].join('\r\n') + '\r\n',
  )
  assert.equal(exportDrafts(checked.map(toggleDraft), true), null)
})

test('hold each duplicate even if the other copy is incomplete', () => {
  const rows = readReferrals(header + 'R901,C202,HOME\r\nR901,,RIDE\r\nR902,C202,HOME\r\n')
  assert.deepEqual(
    rows.map((r) => r.issues.length),
    [1, 2, 0],
  )
  const data = exportDrafts(rows.map(toggleDraft), false)
  assert.ok(!data.includes('R901'))
  assert.ok(data.includes('test,R902,C202,HOME,Home visit,confirmed'))
})

test('name the CSV constraint and check the size before reading', async () => {
  assert.throws(() => readReferrals(header + '"R501","C601","MEAL"'), /unquoted fields/)
  assert.throws(
    () => readReferrals('"referral_id",client_code,service_code\nR501,C601,MEAL'),
    /unquoted fields/,
  )
  const text = async () => example
  assert.equal((await readReferralFile({ size: 4096, text })).rows.length, 5)
  await assert.rejects(
    readReferralFile({ size: 4097, text: () => assert.fail('read oversized file') }),
    /4 KB \(4,096 bytes\)/,
  )
})

test('reject unexpected fields, shapes and codes instead of guessing', () => {
  for (const bad of [
    'no sign-in needed',
    '10 to 20 hours',
    '🍎',
    'R111,C101,Meals',
    'R101,C123,HOME,other',
    'RXXX,C101,MEAL',
    'R100,C102, HOME',
    ',,',
    'R100,C123,MEAL\n'.repeat(6),
  ]) {
    assert.throws(() => readReferrals(header + bad))
  }
  for (const row of [',C101,MEAL', 'R101,,RIDE', 'R101,C204,']) {
    assert.equal(exportDrafts(readReferrals(header + row).map(toggleDraft), false), null)
  }
  assert.throws(() => readReferrals('referral_id,client,service_code\nR123,C345,MEAL'))
})
