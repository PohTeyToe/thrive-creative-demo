import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PDFDocument, PDFName } from 'pdf-lib'
import { makePDF } from '../src/brief.js'
import { newTeam, rank, propose } from '../src/rules.js'

test('no assumptions about test data in a new team', () => {
  const team = newTeam(false)
  assert.equal(rank(team).request, '')
  team.rows[1].people = '2'
  team.rows[1].minutes = '12'
  const discovery = rank(team)
  assert.equal(propose(discovery, team), null)
  assert.match(discovery.request, /Copy visit logs/)
  assert.doesNotMatch(discovery.request, /Retype referrals|Check visit counts/)
  team.rows[1].ready = true
  assert.equal(rank(team).request, '')
})

test('every workflow produces a single letter page, including large estimates', async () => {
  const team = newTeam(false)
  team.rows = team.rows.map((row, i) => ({
    ...row,
    people: String(999 - i),
    minutes: '10079',
    ready: true,
  }))
  team.target = 75
  for (const row of team.rows) {
    const ranking = rank(team)
    const plan = propose(ranking, team)
    const pdf = await PDFDocument.load(await makePDF(plan, ranking.entries))
    assert.equal(pdf.getPageCount(), 1)
    assert.deepEqual(pdf.getPage(0).getSize(), { width: 612, height: 792 })
    assert.equal(pdf.getTitle(), plan.task.title + ' | Pilot brief')
    assert.equal(pdf.getAuthor(), 'Abdallah Safi')
    const link = pdf.context.lookup(pdf.getPage(0).node.Annots().get(0))
    const action = link.get(PDFName.of('A'))
    assert.equal(action.get(PDFName.of('URI')).decodeText(), 'https://thrive-creative-demo.vercel.app')
    row.ready = false
  }
})

test('client copy is independent of the ticket and all notes', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 0, 1) })
  const team = newTeam(true)
  const { entries } = rank(team)
  const first = await makePDF(propose(rank(team), team), entries)
  team.note = 'Private example 🐝'
  const second = await makePDF(propose(rank(team), team), entries)
  assert.deepEqual(first, second)
})
