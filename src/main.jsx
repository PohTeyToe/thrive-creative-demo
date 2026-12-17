import React, { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  guide,
  week,
  timeBasis,
  fullYear,
  target,
  example,
  duration,
  newTeam,
  rank,
  propose,
} from './rules'
import Icon from './Icons'
import Printer from './Printer'
import Referrals, { sampleBatch } from './Referrals'
import Timing, { Trials, newTrial } from './Timing'
import './style.css'
import './lab.css'

function Source({ href, children }) {
  return (
    <a className="source" href={href} target="_blank" rel="noreferrer">
      {children} <Icon name="external" size={14} />
    </a>
  )
}

function Copy({ text, label, preview = false }) {
  const [result, setResult] = useState('')
  const fallback = useRef(null)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setResult('Copied')
    } catch {
      setResult('Copy manually')
      requestAnimationFrame(() => {
        fallback.current?.focus()
        fallback.current?.select()
      })
    }
  }
  return (
    <>
      <button className="key" onClick={copy}>
        <Icon name={result === 'Copied' ? 'tick' : 'copy'} size={18} />
        <span aria-live="polite">{result || label}</span>
      </button>
      {result === 'Copy manually' ? (
        <textarea ref={fallback} aria-label={label} readOnly value={text} />
      ) : (
        preview && result && <p className="copied">{text}</p>
      )}
    </>
  )
}

function Finding({ model, changePeriod, openExample, open, goal, duplicate }) {
  return (
    <>
      <div className="finding">
        <h1 tabIndex={-1}>
          {model.hours} hours a week. <br />
          <span>{model.workdays} days of work.</span>
        </h1>
        <p className="comparison">
          If {guide.people} staff each lose an hour a week to admin, that’s{' '}
          <strong>{example(false).roles} of a full-time role</strong>. An hour each workday adds up
          to <strong>{example(true).roles} full-time roles</strong>.
        </p>
        <Source href={guide.article + '#:~:text=For%20a%20Canadian%20nonprofit%20with'}>
          Thrive’s nonprofit guide
        </Source>
      </div>
      <div className="choose">
        <div className="period" aria-label="Time lost per person" role="group">
          <button aria-pressed={!model.daily} onClick={() => changePeriod(false)}>
            1 hour per week
          </button>
          <button aria-pressed={model.daily} onClick={() => changePeriod(true)}>
            1 hour per day
          </button>
        </div>
        <details className="assumption">
          <summary>
            Assuming {week.hours}h over {week.days} days <span>See math</span>{' '}
            <Icon name="caret" size={13} />
          </summary>
          <blockquote cite={guide.article}>
            “one hour per person per week lost to bad tooling adds up to nearly two full-time
            positions”
          </blockquote>
          <p>The guide’s estimate fits an hour per workday for each person.</p>
          <p>
            The guide’s intake example equates {guide.intakeHours.toLocaleString('en-CA')} hours
            with two-thirds of a full-time year. Assuming {week.weeks} weeks a year and {week.days}{' '}
            equal workdays per week, that’s {fullYear.toLocaleString('en-CA')} hours a year or{' '}
            {week.hours} a week.
          </p>
          <p>
            For {guide.people} staff, an hour each per week is {example(false).hours} hours, or{' '}
            {example(false).roles} of a role. An hour each per day would be {example(true).hours}{' '}
            hours a week, equivalent to {example(true).roles} full-time roles.
          </p>
          <Source href={guide.article + '#:~:text=Staff%20hours%20are%20the%20bigger%20number'}>
            Intake example
          </Source>
          <Copy key={model.daily} text={model.line} label="Copy estimate" preview />
        </details>
        <div className="actions">
          <button className="key primary" onClick={openExample}>
            Compare tasks <Icon name="arrow" />
          </button>
        </div>
        <Trials {...{ open, goal, duplicate }} />
      </div>
    </>
  )
}

function InputRow({ entry, values, edit, sample }) {
  const { task, ready, blank, people, minutes, error } = entry
  const label = task.name + ' '
  return (
    <div className={'time-row' + (error ? ' error' : '')}>
      <span className="task-label">{task.name}</span>
      <input
        aria-label={label + 'staff'}
        inputMode="numeric"
        autoComplete="off"
        placeholder="–"
        readOnly={sample}
        value={values.people}
        aria-invalid={!blank && !people}
        onChange={(e) => edit({ people: e.target.value })}
      />
      <input
        aria-label={label + 'minutes per person'}
        inputMode="numeric"
        autoComplete="off"
        placeholder="–"
        readOnly={sample}
        value={values.minutes}
        aria-invalid={!blank && !minutes}
        onChange={(e) => edit({ minutes: e.target.value })}
      />
      <span className="select">
        <select
          aria-label={label + 'frequency'}
          disabled={sample}
          value={values.period}
          onChange={(e) => edit({ period: e.target.value })}
        >
          <option value="week">Week</option>
          <option value="day">Day</option>
        </select>
        {!sample && <Icon name="caret" size={14} />}
      </span>
      <button
        type="button"
        className="check"
        aria-label={label + 'has approved test records'}
        aria-pressed={ready}
        onClick={() => edit({ ready: !ready })}
      >
        <span>{ready && <Icon name="tick" size={17} />}</span>
      </button>
    </div>
  )
}

function Discovery({ sample, team, patch, ranking, switchMode, go }) {
  const { pick, leaders, hint, rows } = ranking
  function edit(index, fields) {
    const rows = team.rows.map((row, i) => {
      if (i !== index) return row
      const next = { ...row, ...fields }
      if (!next.people.trim() && !next.minutes.trim() && !('ready' in fields)) {
        return { people: '', minutes: '', period: next.period, ready: false }
      }
      return next
    })
    patch({ tie: null, rows })
  }
  return (
    <>
      <div className="section-head">
        <div className="mode">
          <span>{sample ? 'Sample nonprofit' : 'Your team · Local only'}</span>
          <button onClick={switchMode}>
            {sample ? 'Use my numbers' : 'Try sample'} <Icon name="arrow" size={16} />
          </button>
        </div>
        <h1 tabIndex={-1}>
          {sample ? 'Where do ' + ranking.total / 3600 + ' hours go?' : 'What should we fix first?'}
        </h1>
      </div>
      <div className="entry">
        <p className="lead">Minutes per person. Only tasks with approved test records qualify.</p>
        <div className="time-log">
          <div aria-hidden="true" className="time-row captions">
            <span>Task</span>
            <span>Staff</span>
            <span>Min</span>
            <span>Per</span>
            <span>Data</span>
          </div>
          {rows.map((entry, i) => (
            <InputRow
              key={entry.index}
              {...{ entry, sample }}
              values={team.rows[i]}
              edit={(fields) => edit(i, fields)}
            />
          ))}
        </div>
        <p className="aside">
          {sample
            ? 'Fixed example. Untick a task to see what moves up.'
            : 'Count each minute once. Leave unused rows empty.'}{' '}
          {timeBasis}
        </p>
        <div className={'choice' + (ranking.error ? ' warn' : '')} role="status">
          {pick ? (
            <>
              <b>
                {sample && 'Sample · '}
                {pick.task.name} first · {duration(pick.seconds)}/week
              </b>
              <span>
                {leaders.length > 1
                  ? 'Your choice among tied tasks.'
                  : 'Most time among tasks with test records.'}
              </span>
            </>
          ) : (
            hint
          )}
        </div>
        {leaders.length > 1 && (
          <div role="group" aria-label="Break the tie" className="ties">
            {leaders.map((r) => (
              <button
                key={r.index}
                aria-pressed={r.index === team.tie}
                onClick={() => patch({ tie: r.index })}
              >
                {r.task.name}
              </button>
            ))}
          </div>
        )}
        <div className="test-controls">
          <button className="text-link" onClick={() => go(0)}>
            <Icon name="back" size={16} />
            Guide
          </button>
          {ranking.request ? (
            <Copy key={ranking.request} text={ranking.request} preview label="Copy data request" />
          ) : (
            <button className="key primary" onClick={() => go(2)} disabled={!pick}>
              See pilot brief <Icon name="arrow" />
            </button>
          )}
        </div>
      </div>
    </>
  )
}

function Pilot({ ranking, plan, team, patch, go, resume }) {
  const [message, setMessage] = useState('')
  async function download() {
    setMessage('Preparing…')
    try {
      const { makePDF } = await import('./brief.js')
      const file = await makePDF(plan, ranking.entries)
      const link = document.createElement('a')
      link.download = 'timecard-' + plan.task.name.toLowerCase().replaceAll(' ', '-') + '.pdf'
      link.href = URL.createObjectURL(new Blob([file], { type: 'application/pdf' }))
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      setMessage('')
    } catch {
      setMessage('Retry PDF')
    }
  }
  return (
    <>
      <div className="section-head">
        <div className="mode">
          <span>
            {plan.label} · {plan.task.name}
          </span>
          <button onClick={() => go(1)}>
            Edit inputs <Icon name="back" size={16} />
          </button>
        </div>
        <h1 tabIndex={-1}>{plan.task.title}.</h1>
        <p className="lead">{plan.task.flow}</p>
        <button className="try-referrals" onClick={() => go(4)}>
          Test the {plan.percent}% goal <Icon name="arrow" size={17} />
        </button>
        {plan.task.referrals && (
          <button className="try-referrals" onClick={() => go(3)}>
            {resume ? 'Resume intake review' : `Try ${guide.cases} sample referrals`}{' '}
            <Icon name="arrow" size={17} />
          </button>
        )}
      </div>
      <div className="pilot">
        <label className="goal">
          Target time reduction <strong>{plan.percent}%</strong>
          <input
            aria-label="Target time reduction"
            aria-valuetext={plan.percent + ' percent'}
            type="range"
            min={target.min}
            max={target.max}
            step={target.step}
            value={plan.percent}
            onChange={(e) => patch({ target: Number(e.target.value) })}
          />
        </label>
        <p className="aside">
          <b>
            {team.sample && 'Sample · '}
            {duration(plan.recovered)} back per week
          </b>{' '}
          at the same workload. No payroll savings assumed.
        </p>
        <div className="criterion">
          <h2>When to continue</h2>
          <p>{plan.criteria[0]}</p>
          <details>
            <summary>
              See checks and ticket <Icon name="caret" size={16} />
            </summary>
            <div className="conditions">
              {plan.task.tests.map((test) => (
                <p key={test}>{test}</p>
              ))}
            </div>
            <textarea aria-label="Engineering ticket" value={plan.ticket} readOnly />
            <label className="note">
              Internal note <span>Copied verbatim · excluded from PDF</span>
              <input
                autoComplete="off"
                value={team.note}
                onChange={(e) => patch({ note: e.target.value })}
                placeholder="Add a constraint for the engineer"
              />
            </label>
          </details>
        </div>
        <div className="actions">
          <button className="key primary" onClick={download} disabled={message === 'Preparing…'}>
            <Icon name="download" size={17} />
            {message || 'Client PDF'}
          </button>
          <Copy key={plan.ticket} text={plan.ticket} label="Copy ticket" />
        </div>
      </div>
    </>
  )
}

function App() {
  const [step, setStep] = useState(0)
  const [desk, setDesk] = useState({})
  const [paused, setPaused] = useState(false)
  const [daily, setDaily] = useState(false)
  const [sample, setSample] = useState(true)
  const [demo, setDemo] = useState(() => newTeam(true))
  const [own, setOwn] = useState(() => newTeam(false))
  const main = useRef(null)
  const inputs = sample ? demo : own
  const model = example(daily)
  const ranking = rank(inputs)
  const selected = inputs.rows[ranking.pick?.index]
  const team = { ...inputs, note: selected?.note ?? '' }
  const review = desk[sample] || {}
  const batch = review.current || sampleBatch()
  function setBatch(current) {
    setDesk((prev) => ({
      ...prev,
      [sample]: {
        ...prev[sample],
        current,
        [current.sample ? 'example' : 'file']: current,
      },
    }))
  }
  const plan = propose(ranking, team)
  function patch(fields) {
    const update = sample ? setDemo : setOwn
    if ('note' in fields || 'trial' in fields) {
      update((prev) => ({
        ...prev,
        rows: prev.rows.map((row, i) => (i === ranking.pick.index ? { ...row, ...fields } : row)),
      }))
    } else {
      update((prev) => ({ ...prev, ...fields }))
    }
  }
  function changePeriod(value) {
    setDaily(value)
    setDemo((t) => ({ ...t, rows: t.rows.map((r) => ({ ...r, period: value ? 'day' : 'week' })) }))
  }
  const sampleRows = sampleBatch().rows
  const duplicate = sampleRows.findIndex((row) => row.issues.includes('Duplicate referral ID'))
  function open(next) {
    setSample(true)
    setDemo((t) => ({
      ...t,
      rows: t.rows.map((row, i) => (i === 0 ? { ...row, ready: true } : row)),
      tie: null,
    }))
    if (next === 3) {
      setDesk((prev) => ({
        ...prev,
        true: {
          ...prev.true,
          current: { ...(prev.true?.example || sampleBatch()), index: duplicate },
        },
      }))
    }
    go(next)
  }
  function go(next) {
    if (next === 0) setSample(true)
    setStep(next)
    window.scrollTo(0, 0)
    requestAnimationFrame(() => main.current.querySelector('h1')?.focus({ preventScroll: true }))
  }
  function discovery(isSample) {
    setSample(isSample)
    go(1)
  }
  return (
    <div className={'page step-' + step + (paused ? ' still' : '')}>
      <svg width="0" height="0" className="filters" aria-hidden="true">
        <filter id="ink" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".68" numOctaves="3" result="noise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="1.6"
            xChannelSelector="R"
            yChannelSelector="G"
            result="rough"
          />
          <feColorMatrix in="noise" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  8 0 0 0 -2.15" />
          <feComposite in="rough" operator="in" />
        </filter>
      </svg>

      <header>
        <div className="wordmark">
          <img src="/timecard.svg" alt="" />
          Timecard
        </div>
        <nav aria-label="Discovery">
          <button aria-current={step === 0 ? 'step' : undefined} onClick={() => go(0)}>
            Guide
          </button>
          <Icon name="next" size={15} />
          <button
            aria-current={step === 1 && !sample ? 'step' : undefined}
            onClick={() => discovery(false)}
          >
            Your team
          </button>
          <Icon name="next" size={15} />
          <button
            aria-current={step === 2 ? 'step' : undefined}
            disabled={!plan}
            onClick={() => go(2)}
          >
            Pilot brief
          </button>
        </nav>
      </header>
      <main ref={main}>
        <div className="content" key={step}>
          {step === 0 && (
            <Finding
              {...{ model, changePeriod, open }}
              goal={demo.target}
              duplicate={sampleRows[duplicate].id}
              openExample={() => discovery(true)}
            />
          )}
          {step === 1 && (
            <Discovery
              {...{ sample, team, patch, ranking, go }}
              switchMode={() => discovery(!sample)}
            />
          )}
          {step === 2 && plan && (
            <Pilot
              {...{ team, patch, plan, ranking, go }}
              resume={!batch.sample || batch.rows.some((row) => row.confirmed)}
            />
          )}
          {step === 4 && plan && (
            <Timing
              plan={plan}
              trial={selected.trial || newTrial()}
              setTrial={(trial) => patch({ trial })}
              back={() => go(2)}
            />
          )}
          {step === 3 && (
            <Referrals
              review={review}
              batch={batch}
              setBatch={setBatch}
              task={plan.task}
              back={() => go(2)}
            />
          )}
        </div>
        {step !== 4 && <Printer {...{ step, model, ranking, plan, paused, setPaused, batch }} />}
      </main>
      <footer>
        <Source href="https://abdallah-safi.vercel.app">Abdallah Safi</Source>
        {step === 1 && (
          <Source href="https://www.thrivecreative.ltd/non-profits/">
            Thrive’s nonprofit work
          </Source>
        )}
        {step === 2 && (
          <>
            <Source href={guide.method + '#:~:text=five%20real%20recent%20examples'}>
              Thrive’s method
            </Source>
            <Source href={guide.scope}>Proof of fit</Source>
          </>
        )}
      </footer>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
