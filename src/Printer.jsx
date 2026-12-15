import React from 'react'
import { duration, guide, week } from './rules'
import Icon from './Icons'
import './printer.css'

function Desk() {
  return (
    <div className="desk" aria-hidden="true">
      <svg className="cable" viewBox="0 0 880 620" fill="none">
        <defs>
          <path
            id="wire"
            d="M452 369 C 463 303 618 355 645 253 S 535 106 653 37 S 836 100 1143 -164 L2160 -520"
          />
        </defs>
        <g strokeLinecap="round">
          <use href="#wire" stroke="#182439" strokeWidth="24" />
          <use href="#wire" y="-3" stroke="#36465b" strokeWidth="18" />
          <use href="#wire" y="-6" stroke="#596578" strokeWidth="9" />
          <use href="#wire" y="-7" stroke="#98a5b7" strokeWidth="3" />
        </g>
      </svg>
      <div className="cord-end" />
      <div className="pencil">
        <div />
        <i />
        <b />
      </div>
      {['green', 'orange'].map((color) => (
        <svg
          key={color}
          className={'clip ' + color}
          viewBox="0 0 42 104"
          fill="none"
          strokeLinecap="round"
        >
          <defs>
            <path id={color} d="M25 35v45a7 7 0 0 1-14 0V16a12 12 0 0 1 24 0v65a16 16 0 0 1-32 0V32" />
          </defs>
          <use href={'#' + color} stroke="currentColor" strokeWidth="5.7" />
          <use href={'#' + color} stroke="#ffffff" opacity=".45" x="-1" y="-1" strokeWidth="1.6" />
        </svg>
      ))}
    </div>
  )
}

function Title({ children }) {
  return (
    <div className="slip-head">
      <i />
      {children}
      <i />
    </div>
  )
}

function Stamp({ children }) {
  return (
    <div className="stamp-zone">
      <span key={children} className="stamp">
        {children}
      </span>
    </div>
  )
}

function ExampleSlip({ model }) {
  const count = model.workdays
  return (
    <>
      <Title>
        {model.daily && 'Sample · '}
        {guide.people}
        {!model.daily && ' staff'} × {model.each}h
      </Title>
      <div className="hours">{model.hours} hours</div>
      <div className="per-week">Each mark = {week.hours / week.days}h</div>
      <div className="punches" aria-hidden="true">
        {Array.from({ length: exampleSlots }, (_, i) => (
          <i className={i < count ? 'filled' : ''} key={i} style={{ '--n': i }} />
        ))}
      </div>
      <Stamp>{model.roles + ' roles'}</Stamp>
    </>
  )
}
const exampleSlots = ((guide.people * guide.hours * week.days) / week.hours) * week.days

function PrioritySlip({ ranking }) {
  const max = Math.max(1, ...ranking.rows.map((r) => r.seconds))
  let status = 'Add time'
  if (ranking.error) status = 'Check time'
  else if (ranking.pick) status = ranking.pick.task.name
  else if (ranking.leaders.length) status = 'Tied'
  else if (ranking.total) status = 'Need data'
  return (
    <>
      <div className="printed-jobs">
        {ranking.rows.map((row) => {
          const amount = row.error ? '?' : row.seconds ? duration(row.seconds) : '—'
          return (
            <div
              key={row.index}
              className={
                'job' + (row === ranking.pick ? ' chosen' : '') + (amount.length > 6 ? ' compact' : '')
              }
            >
              <span>{row.task.name}</span>
              <b>{amount}</b>
              <i style={{ '--share': (row.seconds || 0) / max }} />
            </div>
          )
        })}
      </div>
      <Stamp>{status}</Stamp>
    </>
  )
}

function PilotSlip({ plan }) {
  return (
    <>
      <div className="printed-jobs projection">
        <div className="pilot-task">{plan.task.name}</div>
        <div className="job">
          <span>Now</span>
          <b>{duration(plan.seconds)}</b>
          <i style={{ '--share': 1 }} />
        </div>
        <div className="job chosen">
          <span>Aim for</span>
          <b>{duration(plan.left)}</b>
          <i style={{ '--share': plan.left / plan.seconds }} />
        </div>
        <div className="weekly">Time back per week</div>
      </div>
      <div
        className={
          'payout ' +
          (duration(plan.recovered).length > 8
            ? 'long'
            : duration(plan.recovered).length > 4
              ? 'medium'
              : '')
        }
      >
        <Stamp>{duration(plan.recovered)}</Stamp>
      </div>
    </>
  )
}

// Print the source before any figures emerge, on both the ranking and the pilot.
function WorkSlip({ ranking, pilot }) {
  const heading = (ranking.sample ? 'Sample ' : 'Your ') + (pilot ? 'goal' : 'week')
  return (
    <>
      <Title>{heading}</Title>
      {pilot ? <PilotSlip plan={pilot} /> : <PrioritySlip ranking={ranking} />}
    </>
  )
}

function ReferralSlip({ batch }) {
  const row = batch.rows[batch.index]
  const status = !row
    ? 'Check file'
    : row.issues.length
      ? 'On hold'
      : row.confirmed
        ? 'Confirmed'
        : 'Review'
  return (
    <>
      <Title>{batch.sample ? 'Sample source' : 'Test source'}</Title>
      <div className="printed-jobs">
        {[
          ['Referral ID', row?.id],
          ['Client code', row?.client],
          ['Service', row?.code],
        ].map(([field, value]) => (
          <div className="job" key={field}>
            <span>{field}</span>
            <b>{value || '—'}</b>
          </div>
        ))}
      </div>
      <Stamp>{status}</Stamp>
    </>
  )
}
export default function Printer({ step, model, ranking, plan, paused, setPaused, batch }) {
  let tone, feedKey, slip
  if (step === 0) {
    tone = model.daily ? 'what-if' : 'guide'
    feedKey = tone
    slip = <ExampleSlip model={model} />
  } else if (step === 3) {
    tone = batch.rows[batch.index]?.confirmed ? 'goal' : 'pending'
    feedKey = 'draft:' + batch.index + ':' + batch.sample
    slip = <ReferralSlip batch={batch} />
  } else {
    const pilot = step === 2 ? plan : null
    tone = pilot ? 'goal' : ranking.pick ? 'chosen' : 'pending'
    feedKey = step + ':' + ranking.sample
    slip = <WorkSlip ranking={ranking} pilot={pilot} />
  }
  const motion = paused ? 'Resume motion' : 'Pause motion'
  return (
    <div
      className={'scene ' + tone + (paused ? ' paused' : '')}
      aria-label="Timecard printer"
      role="group"
    >
      <div className="assembly">
        <Desk />
        <div className="base" aria-hidden="true">
          <i />
          <i />
        </div>
        <div className="housing grain" aria-hidden="true">
          <div className="recess">
            <div className="slot" />
          </div>
          <div className="ribs side-left" />
          <div className="ribs side-right" />
        </div>
        <div className="feed" aria-live="polite" aria-atomic="true">
          <div className="sheet" key={feedKey}>
            <div className="slip grain">
              <div className="holes" />
              <div className="holes right" />
              {slip}
              <div className="barcode" />
            </div>
          </div>
          <div className="paper-shade" />
        </div>
        <div className="lip" aria-hidden="true" />
        <div className="console grain">
          <div className="badge" aria-hidden="true">
            <img src="/timecard.svg" alt="" />
            Timecard
          </div>
          <div className="vents" aria-hidden="true" />
          <div className="lens" aria-hidden="true">
            <i key={tone} />
          </div>
          <button
            className="power"
            aria-label={motion}
            title={motion}
            onClick={() => setPaused(!paused)}
          >
            <span>
              <Icon name={paused ? 'play' : 'pause'} />
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
