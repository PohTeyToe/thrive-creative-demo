import React from 'react'
import { evaluate, trialRows, record } from './trial'
import Icon from './Icons'

const units = ['Manual', 'Draft', 'Review']
const clock = (value) => Math.floor(value / 60) + ':' + String(value % 60).padStart(2, '0')

export function Watch({ run }) {
  const angle = run ? (270 * run.total) / Math.max(run.old, run.total) - 135 : -135
  return (
    <div className="watch" aria-hidden="true">
      <i className="crown" />
      <i className="winder" />
      <div className="face">
        <div className="ticks" />
        <div className="readout">{run ? clock(run.total) : '–:––'}</div>
        <div className="hand" style={{ transform: 'rotate(' + angle + 'deg)' }} />
        <i className="pin" />
        <div className="bezel">WITH REVIEW</div>
      </div>
    </div>
  )
}

export function Trials({ open, goal, duplicate }) {
  return (
    <div className="trials">
      <button onClick={() => open(3)} className="experiment">
        <span className="twins" aria-hidden="true">
          <i>{duplicate}</i>
          <i>{duplicate}</i>
        </span>
        <span>
          <small>Sample referrals</small>Inspect duplicate
        </span>
        <Icon name="arrow" size={18} />
      </button>
      <button onClick={() => open(4)} className="experiment">
        <Watch run={{ total: 1, old: 1.5 }} />
        <span>
          <small>With review</small>Test the {goal}% goal
        </span>
        <Icon name="arrow" size={18} />
      </button>
    </div>
  )
}

export function newTrial() {
  return { rows: trialRows(), extra: 0, checks: [false, false], edited: false }
}

export default function Timing({ plan, trial, setTrial, back }) {
  const { rows, extra, checks, edited } = trial
  const run = evaluate(rows, extra, plan.percent, checks)
  const max = run && Math.max(run.old, run.total)
  function change(i, j, value) {
    setTrial({
      ...trial,
      edited: true,
      checks: [false, false],
      rows: rows.map((row, k) => (i === k ? row.map((v, l) => (l === j ? value : v)) : row)),
    })
  }
  return (
    <div className="timing">
      <div className="section-head">
        <div className="mode">
          <span>Timing exercise · {plan.task.name}</span>
          <button onClick={back}>
            <Icon name="back" size={16} /> Pilot
          </button>
        </div>
        <h1 tabIndex={-1}>
          Does it still save {plan.percent}% <span>after review?</span>
        </h1>
        <p className="lead">
          {edited ? 'Edited' : 'Sample'} times for the same five {plan.task.unit}. Drag to add a
          second check.
        </p>
      </div>
      <div className="instrument">
        <Watch run={run} />
        <div className="strip" role="status">
          {run ? (
            <>
              <div>
                Manual <b>{clock(run.old)}</b>
              </div>
              <div className="track">
                <div style={{ width: (100 * run.old) / max + '%' }} />
              </div>
              <div>
                Draft + review <b>{clock(run.total)}</b>
              </div>
              <div className="track">
                <div style={{ width: (100 * run.draft) / max + '%' }} />
                <div style={{ width: (100 * run.review) / max + '%' }} />
              </div>
              <small>Limit {clock(run.limit)} · min:sec</small>
              <strong className={run.total > run.limit ? 'miss' : ''}>{run.verdict}</strong>
            </>
          ) : (
            <b>Enter 1–9999 whole seconds in each field.</b>
          )}
        </div>
      </div>
      <div className="measure">
        <label className="goal">
          Extra review per record <strong>+{extra}s</strong>
          <input
            type="range"
            min="0"
            max="90"
            step="1"
            value={extra}
            onChange={(e) => setTrial({ ...trial, extra: +e.target.value })}
          />
        </label>
        {run && (
          <div className="breakdown">
            Drafting {run.draft}s + review {run.review}s = {run.total}s
            <b>
              {run.limit >= run.total
                ? run.limit - run.total + 's to spare across all five'
                : run.total - run.limit + 's over the limit across all five'}
            </b>
          </div>
        )}
        <details className="times">
          <summary>
            Edit five timings <Icon name="caret" size={15} />
          </summary>
          <p>Seconds per record. Review excludes the extra time above. Edits reset checks.</p>
          <div className="timing-grid">
            <span>#</span>
            {units.map((x) => (
              <span key={x}>{x}</span>
            ))}
            {rows.map((row, i) => (
              <React.Fragment key={i}>
                <span>{i + 1}</span>
                {row.map((value, j) => (
                  <input
                    key={j}
                    aria-label={units[j] + ' ' + (i + 1)}
                    inputMode="numeric"
                    aria-invalid={!/^[1-9]\d{0,3}$/.test(value)}
                    value={value}
                    onChange={(e) => change(i, j, e.target.value)}
                  />
                ))}
              </React.Fragment>
            ))}
          </div>
        </details>
      </div>
      <div className="quality">
        <h2>Which checks passed?</h2>
        <p>Simulate the reviewer’s decision.</p>
        {plan.task.tests.map((t, i) => (
          <label key={i}>
            <input
              type="checkbox"
              checked={checks[i]}
              onChange={() =>
                setTrial({ ...trial, checks: checks.map((v, k) => (i === k ? !v : v)) })
              }
            />
            {t}
          </label>
        ))}
        <div className="actions">
          {run && (
            <a
              className="key primary"
              download="timing-exercise.txt"
              href={
                'data:text/plain;charset=utf-8,' +
                encodeURIComponent(record(plan, rows, extra, checks, run))
              }
            >
              <Icon name="download" size={16} /> Save result
            </a>
          )}
          <button className="text-link" onClick={() => setTrial(newTrial())}>
            Reset sample
          </button>
        </div>
      </div>
    </div>
  )
}
