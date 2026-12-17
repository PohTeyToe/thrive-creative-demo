import test from 'node:test'
import assert from 'node:assert/strict'
import { trialRows, evaluate } from '../src/trial.js'

test('review cost and both checks determine the decision', () => {
  const rows = trialRows()
  const trial = (extra, checks = [true, true]) => evaluate(rows, extra, 25, checks)
  assert.equal(trial(20).total, 450)
  assert.equal(trial(20).verdict, 'Continue pilot')
  assert.equal(trial(21).verdict, 'Too slow')
  assert.equal(trial(0, [true, false]).verdict, 'Check quality')
  rows[0][0] = '119'
  assert.equal(trial(20).verdict, 'Too slow')
  for (const value of ['', '0', '3.5', '1e4', '-2', ' 12', '10000']) {
    rows[0][0] = value
    assert.equal(trial(0), null)
  }
  assert.equal(evaluate(rows.slice(1), 0, 25, [true, true]), null)
})
