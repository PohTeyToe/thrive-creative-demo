// Thrive's illustrative headcount and time are separate from our workweek and pilot assumptions.
export const guide = {
  people: 15,
  hours: 1,
  cases: 5,
  intakeHours: 1300,
  share: 2 / 3,
  article: 'https://www.thrivecreative.ltd/articles/canadian-nonprofits-cut-software-costs/',
  method: 'https://www.thrivecreative.ltd/articles/business-process-automation/',
  scope: 'https://www.thrivecreative.ltd/how-it-works/',
}
export const fullYear = guide.intakeHours / guide.share
const weeks = 52
export const week = { weeks, hours: fullYear / weeks, days: 5 }
export const target = { initial: 25, min: 5, max: 75, step: 5 }
export const peopleLimit = 999
export const timeBasis = 'Daily minutes × ' + week.days + ' workdays per week. Weekly totals as entered.'
const minutesPerDay = 24 * 60

export function example(daily) {
  const each = guide.hours * (daily ? week.days : 1)
  const hours = guide.people * each
  const roles = hours / week.hours
  const workdays = roles * week.days
  const period = daily ? 'day' : 'week'
  const capacity = roles < 1 ? roles + ' of a full-time role' : roles + ' full-time roles'
  const line = `If ${guide.people} staff each lose an hour a ${period} to software, the team loses ${hours} hours a week. Assuming a ${week.hours}-hour week over ${week.days} days, that’s ${capacity}. Which task takes the most time on your team?`
  return { daily, each, hours, roles, workdays, line }
}

export const tasks = [
  {
    name: 'Retype referrals',
    referrals: true,
    title: 'Pre-fill referral forms',
    unit: 'referrals',
    flow: 'Import an approved referral, fill a draft intake form and ask the intake worker to confirm it.',
    tests: [
      'Every populated field matches the source referral.',
      'Flag missing fields and duplicate referrals for review. Never submit automatically.',
    ],
    question: 'Which fields can the intake worker carry over without asking again?',
    outside: 'No automatic enrolment or write to a live case file.',
  },
  {
    name: 'Copy visit logs',
    title: 'Draft case notes',
    unit: 'visits',
    flow: 'Turn a visit log into a dated draft. A case worker checks the source before signing off.',
    tests: [
      'Every draft keeps its visit date and links to the correct source record.',
      'Hold missing or conflicting client IDs for review. Never combine records by name.',
    ],
    question: 'Which visit fields must a case worker confirm before sign-off?',
    outside: 'No generated clinical judgements or automatic filing.',
  },
  {
    name: 'Check visit counts',
    title: 'Reconcile service counts',
    unit: 'reports',
    flow: 'Read a service export, count unique visits by program and show discrepancies before approval.',
    tests: [
      'Totals match the signed-off count for the same reporting period.',
      'Count each visit ID once. Set aside missing IDs and list every excluded row.',
    ],
    question: 'Which ID identifies one visit across the source files?',
    outside: 'No external submission or replacement of reporting systems.',
  },
]

export function newTeam(sample, daily = false) {
  return {
    sample,
    note: '',
    target: target.initial,
    tie: null,
    rows: tasks.map((_, index) => ({
      people: sample ? String([8, 4, 3][index]) : '',
      minutes: sample ? String(guide.hours * 60) : '',
      period: sample && daily ? 'day' : 'week',
      ready: sample,
    })),
  }
}

export function duration(seconds) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor(seconds / 60) % 60
  const s = seconds % 60
  return [h && h + 'h', m && m + 'm', s && s + 's'].filter(Boolean).join(' ') || '0m'
}
function integer(value, max) {
  if (typeof value !== 'string' || !/^\d+$/.test(value.trim())) return null
  const n = Number(value)
  return n > 0 && n <= max ? n : null
}
export function measure(row, index) {
  const task = tasks[index]
  const times = row.period === 'day' ? week.days : row.period === 'week' ? 1 : null
  // Only reject impossible calendar durations. The guide's FTE is not a shift limit.
  const max = row.period === 'day' ? minutesPerDay : row.period === 'week' ? 7 * minutesPerDay : 0
  const people = integer(row.people, peopleLimit)
  const minutes = integer(row.minutes, max)
  const blank = !row.people && !row.minutes && row.ready === false
  const seconds = people && minutes ? people * minutes * 60 * times : null
  let error = ''
  if (!blank && !seconds)
    error = !people
      ? task.name + ' needs a whole staff count from 1 to ' + peopleLimit + '.'
      : task.name + ' needs 1 to ' + max + ' whole minutes per ' + row.period + '.'
  return {
    task,
    index,
    blank,
    people,
    minutes,
    seconds,
    period: row.period,
    ready: row.ready === true,
    error,
  }
}

export function rank(team) {
  const rows = team.rows.map(measure)
  const entries = rows.filter((r) => !r.blank)
  const error = entries.find((r) => r.error)?.error
  const total = error || !entries.length ? null : entries.reduce((s, r) => s + r.seconds, 0)
  const available = total ? entries.filter((r) => r.ready) : []
  const highest = Math.max(0, ...available.map((r) => r.seconds))
  const leaders = available.filter((r) => r.seconds === highest)
  const pick = leaders.length === 1 ? leaders[0] : leaders.find((r) => r.index === team.tie)
  let hint = error
  if (!hint && !entries.length) hint = 'Enter staff and time for at least one task.'
  if (!hint && !leaders.length) hint = 'Confirm approved test records for a task before scoping it.'
  if (!hint && !pick) hint = 'Equal time. Pick which task to test first.'
  const request =
    total && !available.length
      ? (team.sample ? 'Sample tasks · ' : 'Tasks · ') +
        entries.map((r) => r.task.name).join(' / ') +
        '\nWho can approve a review of ' +
        guide.cases +
        ' de-identified examples? Which fields should we leave out, and where can your team show us the records? Please keep personal details out of email.'
      : ''
  return { sample: team.sample, rows, entries, total, error, leaders, pick, hint, request }
}

// Only a valid selection can generate a proposal. Goals are exact whole seconds
// because the input unit is minutes and the slider advances in five-point steps.
export function propose(ranking, team) {
  const { pick, entries, leaders, sample } = ranking
  const percent = team.target
  if (
    !pick ||
    !Number.isInteger(percent) ||
    percent < target.min ||
    percent > target.max ||
    percent % target.step
  )
    return null
  const { task, seconds } = pick
  const recovered = (seconds * percent) / 100
  const left = seconds - recovered
  const label = sample ? 'Sample nonprofit' : 'Team estimates'
  const basis =
    leaders.length > 1
      ? 'Team choice among tied tasks with test records.'
      : 'Most weekly time among entered tasks with test records.'
  const measureText =
    'Time both methods on the same ' +
    guide.cases +
    ' approved ' +
    task.unit +
    ', including review. Require at least ' +
    percent +
    '% less time and both checks below.'
  const criteria = [measureText, ...task.tests]
  const waiting = entries.filter((r) => !r.ready).map((r) => r.task.name)
  const deferred = entries.filter((r) => r.index !== pick.index).map((r) => r.task.name)
  const scope = task.outside + (deferred.length ? ' Later · ' + deferred.join(' / ') + '.' : '')
  const goal = duration(seconds) + ' to ' + duration(left) + ' per week at the same volume and mix.'
  const ticket = [
    task.title + ' | Pilot proposal | ' + label,
    'Task · ' + task.name + ' | ' + duration(seconds) + ' per week. ' + basis,
    'Input · ' +
      pick.people +
      ' staff x ' +
      pick.minutes +
      ' min each per ' +
      pick.period +
      '. Verify permission to use de-identified test records.',
    timeBasis,
    'Flow · ' + task.flow,
    'Time goal · ' + goal + ' Validate this target in the pilot.',
    '',
    'Acceptance criteria',
    ...criteria.map((s) => '[ ] ' + s),
    '',
    'Ask · ' + task.question,
    'Scope limit · ' + scope,
    ...(waiting.length ? ['Confirm test records for ' + waiting.join(', ') + '.'] : []),
    ...(team.note ? ['', 'Team note (verbatim)', team.note] : []),
  ].join('\n')
  return { task, label, percent, seconds, recovered, left, basis, goal, criteria, scope, ticket }
}
