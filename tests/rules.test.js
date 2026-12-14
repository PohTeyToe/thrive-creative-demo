import test from 'node:test'
import assert from 'node:assert/strict'
import { duration, example, measure, newTeam, rank, propose } from '../src/rules.js'

test('keep the published week and hypothetical day apart', () => {
  assert.deepEqual([example(false).hours, example(false).roles], [15, 0.4])
  assert.deepEqual([example(true).hours, example(true).roles], [75, 2])
  assert.match(example(false).line, /an hour a week.*15 hours a week.*0\.4 of a full-time role/)
  assert.match(example(true).line, /an hour a day.*75 hours a week.*2 full-time roles/)
  for (const daily of [false, true]) {
    const plan = rank(newTeam(true, daily))
    assert.equal(plan.total, example(daily).hours * 3600)
    assert.equal(plan.pick.task.name, 'Retype referrals')
  }
})

test('no partial amounts, impossible minutes or unconfirmed inputs enter a proposal', () => {
  const team = newTeam(true)
  for (const bad of [
    'no sign-in needed',
    '10 to 20 hours',
    '1e3',
    '-12',
    '12:45',
    '0',
    '',
    '1.5',
    '1,200',
    '🏷️',
    '9999999999',
  ]) {
    team.rows[1].minutes = bad
    assert.equal(rank(team).total, null)
    assert.equal(propose(rank(team), team), null)
  }
  const row = { people: '2', minutes: '450', period: 'day', ready: true }
  assert.equal(measure(row, 0).seconds, 270000)
  assert.equal(measure({ ...row, minutes: '1440' }, 0).seconds, 2 * 24 * 3600 * 5)
  assert.equal(measure({ ...row, minutes: '1441' }, 0).seconds, null)
  assert.equal(measure({ ...row, period: 'week', minutes: '10080' }, 0).seconds, 2 * 7 * 24 * 3600)
  assert.equal(measure({ ...row, period: 'week', minutes: '10081' }, 0).seconds, null)
  assert.equal(measure({ ...row, people: '1000' }, 0).seconds, null)
  assert.equal(measure({ ...row, period: '' }, 0).seconds, null)
})
test('a 40-hour team can enter either weekly or daily minutes for any workflow', () => {
  for (const [period, minutes] of [
    ['week', '2400'],
    ['day', '480'],
  ]) {
    for (const index of [0, 1, 2]) {
      const team = newTeam(false)
      team.rows[index] = { people: '1', minutes, period, ready: true }
      const ranking = rank(team)
      const plan = propose(ranking, team)
      assert.equal(ranking.total, 40 * 3600)
      assert.equal(plan.left, 30 * 3600)
      assert.equal(plan.recovered, 10 * 3600)
      assert.match(plan.ticket, /Daily minutes × 5 workdays per week. Weekly totals as entered\./)
      assert.doesNotMatch(plan.ticket, /37\.5|sample/i)
    }
  }
})

test('rank only entered work with approved test records, let the user resolve a tie', () => {
  const team = newTeam(false)
  assert.equal(rank(team).total, null)
  team.rows[0] = { people: '5', minutes: '30', period: 'week', ready: false }
  assert.equal(rank(team).pick, undefined)
  team.rows[1] = { people: '1', minutes: '12', period: 'day', ready: true }
  assert.equal(rank(team).pick.task.name, 'Copy visit logs')
  team.rows[2] = { people: '2', minutes: '30', period: 'week', ready: true }
  assert.equal(rank(team).pick, undefined)
  team.tie = 2
  assert.equal(rank(team).pick.task.name, 'Check visit counts')
  assert.equal(rank(team).total, 270 * 60)
  team.rows[0].ready = true
  assert.equal(rank(team).pick.task.name, 'Retype referrals')
})
test('the ticket goal uses only the chosen task, not the entire week', () => {
  const team = newTeam(true)
  for (const [i, expected] of ['2h', '1h', '45m'].entries()) {
    const brief = propose(rank(team), team)
    assert.equal(duration(brief.recovered), expected)
    assert.equal(brief.left + brief.recovered, brief.seconds)
    assert.match(brief.ticket, /Sample nonprofit/)
    assert.ok(brief.ticket.includes('Task · ' + brief.task.name + ' |'))
    assert.match(brief.ticket, /Daily minutes × 5 workdays per week. Weekly totals as entered\./)
    team.rows[i].ready = false
  }
  assert.equal(propose(rank(team), team), null)
})
test('keep small amounts exact and preserve notes only in the internal ticket', () => {
  const team = newTeam(false)
  team.rows[0] = { people: '1', minutes: '1', period: 'week', ready: true }
  team.target = 5
  for (const note of [
    'no sign-in needed',
    '10 to 20 hours',
    'Only open 10 to 6',
    'Bring honey 🐝',
    'No paid overtime',
  ]) {
    team.note = note
    const { ticket, ...brief } = propose(rank(team), team)
    assert.equal(duration(brief.recovered), '3s')
    assert.equal(duration(brief.left), '57s')
    assert.ok(ticket.endsWith(note))
    assert.equal(JSON.stringify(brief).includes(note), false)
  }
})
