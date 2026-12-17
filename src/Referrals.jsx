import React, { useRef, useState } from 'react'
import sampleCSV from './sample-referrals.csv?raw'
import {
  csvLimit,
  exportDrafts,
  readReferralFile,
  readReferrals,
  toggleDraft,
} from './referralData.js'
import { guide } from './rules'
import Icon from './Icons'

function csvURL(csv) {
  return 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
}

export function sampleBatch() {
  return { rows: readReferrals(sampleCSV), sample: true, index: 0 }
}

export default function Referrals({ review, batch, setBatch, back, task }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const { rows, sample, index, error } = batch
  const row = rows[index]
  const pairs = row?.id ? rows.map((r, i) => (r.id === row.id ? i : -1)).filter((i) => i >= 0) : []
  const data = exportDrafts(rows, sample)
  const count = rows.filter((r) => r.confirmed).length
  async function loadFile(e) {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    setBusy(true)
    try {
      const { csv, rows: parsed } = await readReferralFile(file)
      const fromTemplate = csv.trim().replaceAll('\r', '') === sampleCSV.trim().replaceAll('\r', '')
      setBatch({ rows: parsed, index: 0, sample: fromTemplate })
    } catch (err) {
      setBatch({ rows: [], index: 0, sample: false, error: err.message })
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div className="section-head">
        <div className="mode">
          <span>
            {sample ? 'Sample' : 'Test CSV'} · {task.name}
          </span>
          <button onClick={back}>
            <Icon name="back" size={16} />
            Pilot
          </button>
        </div>
        <h1 tabIndex={-1}>Check intake drafts.</h1>
        <p className="lead">Test data only. Files stay in this tab.</p>
      </div>
      <div className="drafts">
        <div className="file-tools">
          <a download="sample-referrals.csv" href={csvURL(sampleCSV)}>
            <Icon name="download" size={16} />
            Sample CSV
          </a>
          <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={loadFile} />
          <button disabled={busy} onClick={() => input.current.click()}>
            Load CSV
          </button>
          {!sample && (
            <button disabled={busy} onClick={() => setBatch(review.example || sampleBatch())}>
              Use sample
            </button>
          )}
          {sample && review.file?.rows.length > 0 && (
            <button disabled={busy} onClick={() => setBatch(review.file)}>
              Resume CSV
            </button>
          )}
        </div>
        {error ? (
          <p role="alert" className="warn">
            {error}
          </p>
        ) : (
          <>
            <div className="draft-tabs" role="group" aria-label="Choose referral">
              {rows.map((item, i) => (
                <button
                  key={i}
                  aria-pressed={i === index}
                  aria-label={
                    'Referral ' +
                    (i + 1) +
                    (item.issues.length ? ', held' : item.confirmed ? ', confirmed' : ', review')
                  }
                  onClick={() => setBatch({ ...batch, index: i })}
                >
                  {i + 1} {item.confirmed ? '✓' : item.issues.length ? '!' : ''}
                </button>
              ))}
            </div>
            {pairs.length > 1 && (
              <div className="matches">
                <b>
                  {row.id} appears on {pairs.length} referrals
                </b>
                <span>Compare the original rows. All copies stay out of the export.</span>
                {pairs.map((i) => (
                  <button
                    key={i}
                    aria-pressed={index === i}
                    onClick={() => setBatch({ ...batch, index: i })}
                  >
                    <span>#{i + 1}</span> <mark>{rows[i].id}</mark> {rows[i].client || '—'} ·{' '}
                    {rows[i].code || '—'}
                  </button>
                ))}
              </div>
            )}
            <div className="draft-fields">
              <div>
                <span>Referral ID</span>
                <b>{row.id || 'Missing'}</b>
              </div>
              <div>
                <span>Client code</span>
                <b>{row.client || 'Missing'}</b>
              </div>
              <div>
                <span>Service</span>
                <b>{row.service ? row.code + ' · ' + row.service : 'Missing'}</b>
              </div>
            </div>
            <p className="review-state" role="status">
              {row.issues.length
                ? row.issues.join(' · ') + '. Held for review.'
                : row.confirmed
                  ? 'Confirmed for export.'
                  : 'Compare the draft with the printed source.'}
            </p>
            <div className="actions">
              <button
                className="key primary"
                disabled={busy || !!row.issues.length}
                onClick={() =>
                  setBatch({
                    ...batch,
                    rows: rows.map((r, i) => (i === index ? toggleDraft(r) : r)),
                  })
                }
              >
                {row.confirmed ? 'Undo confirmation' : 'Confirm draft'}
              </button>
              {data && !busy ? (
                <a
                  className="key"
                  download={(sample ? 'sample' : 'test') + '-intake.csv'}
                  href={csvURL(data)}
                >
                  Export CSV ({count})
                </a>
              ) : (
                <button className="key" disabled>
                  Export CSV ({count})
                </button>
              )}
            </div>
          </>
        )}
        <details>
          <summary>
            CSV format <Icon name="caret" size={15} />
          </summary>
          <p className="aside">
            Use the sample header, unquoted fields and up to {guide.cases} rows. Maximum size is{' '}
            {csvLimit}. IDs start with R and C respectively, followed by three digits. Use MEAL,
            HOME or RIDE. Only confirmed drafts export. Loading a file replaces this batch.
          </p>
        </details>
      </div>
    </>
  )
}
