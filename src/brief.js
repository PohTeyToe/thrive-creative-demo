import { PDFDocument, PDFString, StandardFonts, rgb } from 'pdf-lib'
import { duration, timeBasis } from './rules.js'

const navy = rgb(0.045, 0.14, 0.29)
const blue = rgb(0.08, 0.31, 0.85)
const muted = rgb(0.27, 0.34, 0.43)
const pale = rgb(0.9, 0.94, 0.99)
const green = rgb(0, 0.42, 0.32)
const size = [612, 792]

// Only fixed template text and validated numeric fields enter the client PDF.
// Keep the internal ticket (including its optional note) out of the file.
export async function makePDF(
  { task, label, seconds, recovered, left, basis, percent, criteria, scope },
  entries,
) {
  const doc = await PDFDocument.create()
  doc.setAuthor('Abdallah Safi')
  doc.setTitle(task.title + ' | Pilot brief')
  const page = doc.addPage(size)
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const mono = await doc.embedFont(StandardFonts.CourierBold)
  const text = (s, x, top, pt = 11, font = regular, color = navy, max = 568 - x) => {
    const width = font.widthOfTextAtSize(s, pt)
    const fontSize = width > max ? (pt * max) / width : pt
    page.drawText(s, { x, y: size[1] - top, size: fontSize, font, color })
  }
  const rect = (x, top, width, height, color) =>
    page.drawRectangle({ x, y: size[1] - top - height, width, height, color })
  const caption = (s, x, y) => text(s.toUpperCase(), x, y, 10, mono, blue)
  const lines = (s, x, y, width, pt = 11) => {
    let line = ''
    for (const word of s.split(' ')) {
      const value = line ? line + ' ' + word : word
      if (regular.widthOfTextAtSize(value, pt) > width) {
        text(line, x, y, pt)
        y += 15
        line = word
      } else line = value
    }
    text(line, x, y, pt)
    return y + 15
  }
  rect(0, 0, size[0], 7, blue)
  rect(44, 36, 19, 6, blue)
  rect(44, 45, 13, 6, navy)
  text('Timecard', 71, 50, 17, bold)
  const heading = label.toUpperCase() + '  /  DRAFT PILOT'
  caption(heading, 568 - mono.widthOfTextAtSize(heading, 10), 49)
  text(task.title, 44, 103, 31, bold)
  lines(task.flow, 44, 128, 503, 12)
  rect(44, 164, 524, 82, pale)
  const stats = [
    ['Weekly baseline', duration(seconds)],
    ['Weekly goal', duration(left)],
    ['Weekly time back', duration(recovered)],
  ]
  stats.forEach(([title, n], i) => {
    const x = 60 + i * 172
    text(title, x, 187, 10, bold, muted)
    text(n, x, 220, 22, bold, i === 2 ? green : navy, 153)
  })
  text(
    'Target of ' + percent + '% less time at the same volume and mix. No payroll reduction assumed.',
    44,
    265,
    10.5,
    regular,
    muted,
  )
  caption('Why this task', 44, 302)
  text(basis, 44, 322, 11, bold)
  const longest = Math.max(...entries.map((r) => r.seconds))
  entries.forEach(({ task: t, seconds: n, people, minutes, period, ready }, i) => {
    const y = 348 + i * 25
    text(t.name, 44, y, 11, bold, navy, 108)
    text(people + ' x ' + minutes + ' min/' + period, 159, y, 10, regular, muted, 97)
    rect(261, y - 8, 131, 8, pale)
    rect(261, y - 8, (131 * n) / longest, 8, t === task ? blue : muted)
    text(duration(n), 402, y, 10, bold, navy, 75)
    text(
      t === task ? 'Pilot' : ready ? 'Later' : 'Verify data',
      488,
      y,
      10,
      bold,
      t === task ? blue : muted,
    )
  })
  lines(
    timeBasis + ' Confirm access to de-identified test records before work starts.',
    44,
    424,
    515,
    10,
  )
  rect(44, 457, 524, 1, pale)
  caption('Conditions for continuing', 44, 483)
  let y = 507
  for (const criterion of criteria) {
    page.drawRectangle({
      x: 45,
      y: size[1] - y,
      width: 8,
      height: 8,
      borderWidth: 1.2,
      borderColor: blue,
    })
    y = lines(criterion, 64, y, 494) + 9
  }
  caption('Scope limit', 44, 623)
  lines(scope, 44, 644, 510)
  caption('Ask the team', 44, 692)
  text(task.question, 44, 714, 12, bold)
  rect(44, 738, 524, 1, pale)
  text('Discovery draft   /   Timing and data access need confirmation.', 44, 760, 10, regular, muted)
  text(label.toUpperCase(), 459, 760, 9, mono, muted, 109)
  const site = 'thrive-creative-demo.vercel.app'
  const credit = 'Prepared by Abdallah Safi   /   ' + site
  text(credit, 44, 777, 10, regular, blue)
  const link = doc.context.obj({
    Type: 'Annot',
    Subtype: 'Link',
    Rect: [44, 12, 44 + regular.widthOfTextAtSize(credit, 10), 24],
    Border: [0, 0, 0],
    A: { S: 'URI', URI: PDFString.of('https://' + site) },
  })
  page.node.addAnnot(doc.context.register(link))
  return doc.save()
}
