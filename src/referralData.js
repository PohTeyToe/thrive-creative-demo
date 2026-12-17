import { guide } from './rules.js'

const maxCsvBytes = 4 * 1024
export const csvLimit = maxCsvBytes / 1024 + ' KB (' + maxCsvBytes.toLocaleString('en-CA') + ' bytes)'
const header = 'referral_id,client_code,service_code'
const services = { MEAL: 'Meal delivery', RIDE: 'Transport', HOME: 'Home visit' }
const fields = ['referral ID', 'client code', 'service code']

// Deliberately small interchange format. Reject the whole file if its shape or codes
// are unfamiliar. A missing field or repeated referral ID holds just those rows.
export async function readReferralFile(file) {
  if (file.size > maxCsvBytes) throw new Error('Choose a CSV no larger than ' + csvLimit + '.')
  const csv = await file.text()
  return { csv, rows: readReferrals(csv) }
}

export function readReferrals(csv) {
  if (csv.includes('"')) throw new Error('Use unquoted fields. Remove the double quotes from the CSV.')
  const [columns, ...lines] = csv
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n$/, '')
    .split('\n')
  if (columns !== header) throw new Error('Expected CSV header: ' + header)
  if (!lines.length || lines.length > guide.cases) {
    throw new Error('Use the template with 1 to ' + guide.cases + ' referrals.')
  }
  const ids = new Set()
  const repeated = new Set()
  const rows = lines.map((line, i) => {
    const cells = line.split(',')
    const [id, client, code] = cells
    if (
      cells.length !== fields.length ||
      !line.replaceAll(',', '') ||
      (id && !/^R[0-9]{3}$/.test(id)) ||
      (client && !/^C[0-9]{3}$/.test(client)) ||
      (code && !Object.hasOwn(services, code))
    ) {
      throw new Error('Check row ' + (i + 2) + '. Use the codes in the template.')
    }
    if (id && ids.has(id)) repeated.add(id)
    ids.add(id)
    const issues = fields.filter((_, index) => !cells[index]).map((f) => 'Missing ' + f)
    return { id, client, code, service: services[code] ?? '', issues, confirmed: false }
  })
  for (const row of rows) if (repeated.has(row.id)) row.issues.unshift('Duplicate referral ID')
  return rows
}

export function toggleDraft(row) {
  return row.issues.length ? row : { ...row, confirmed: !row.confirmed }
}

export function exportDrafts(rows, sample) {
  const approved = rows.filter((row) => row.confirmed && !row.issues.length)
  if (!approved.length) return null
  return (
    [
      'source,referral_id,client_code,service_code,service,status',
      ...approved.map((row) =>
        [sample ? 'sample' : 'test', row.id, row.client, row.code, row.service, 'confirmed'].join(','),
      ),
    ].join('\r\n') + '\r\n'
  )
}
