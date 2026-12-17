import { guide, target } from './rules.js'

export function trialRows() {
  return [
    [120, 38, 30],
    [90, 29, 20],
    [150, 49, 35],
    [140, 48, 40],
    [100, 36, 25],
  ].map((row) => row.map(String))
}

// Compare paired totals, including all review time. Never decide on rounded percentages.
export function evaluate(rows, extra, goal, checks) {
  const seconds = (x) => typeof x === 'string' && /^[1-9]\d{0,3}$/.test(x)
  if (
    rows.length !== guide.cases ||
    !rows.every((r) => r.length === 3 && r.every(seconds)) ||
    !Number.isInteger(extra) ||
    extra < 0 ||
    extra > 90 ||
    !Number.isInteger(goal) ||
    goal < target.min ||
    goal > target.max ||
    goal % target.step
  )
    return null
  const sum = (i) => rows.reduce((total, row) => total + Number(row[i]), 0)
  const old = sum(0)
  const draft = sum(1)
  const review = sum(2) + extra * rows.length
  const total = draft + review
  const limit = Math.floor((old * (100 - goal)) / 100)
  const verdict =
    total > limit
      ? 'Too slow'
      : checks.length === 2 && checks.every((v) => v === true)
        ? 'Continue pilot'
        : 'Check quality'
  return { old, draft, review, total, limit, verdict }
}

export function record(plan, rows, extra, checks, run) {
  return [
    'Timecard | Timing exercise only | ' + plan.task.name,
    'Seconds on five paired test records. No client data.',
    'Case,Manual,Draft,Review,Extra review,Total with review',
    ...rows.map(([old, draft, review], i) =>
      [i + 1, old, draft, review, extra, +draft + +review + extra].join(','),
    ),
    'Manual ' +
      run.old +
      's | With review ' +
      run.total +
      's | Target ' +
      plan.percent +
      '% less (at most ' +
      run.limit +
      's)',
    ...plan.task.tests.map((test, i) => (checks[i] ? '[Marked passed] ' : '[Unchecked] ') + test),
    'Decision | ' + run.verdict,
  ].join('\n')
}
