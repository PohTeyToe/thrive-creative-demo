// Run with Playwright available and the production preview on loopback.
// TEST_URL can point to the published demo. Browser downloads are temporary.
const { chromium } = require('playwright')
const fs = require('fs'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME })
  try {
    const p = await browser.newPage({ permissions: ['clipboard-write', 'clipboard-read'] })
    const err = []
    p.on('pageerror', (e) => err.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') err.push(e.text())
    })
    const btn = (name) => p.getByRole('button', { name, exact: true })
    const click = (name) => btn(name).click({ timeout: 3000 })
    const url = process.env.TEST_URL || 'http://127.0.0.1:4173/'
    await p.goto(url)
    const snap = async (name) => {
      await p.waitForTimeout(850)
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name)
      if (process.env.SCREENSHOTS)
        await p.screenshot({
          path: require('path').join(process.env.SCREENSHOTS, name + '.png'),
          fullPage: true,
        })
    }
    for (let width of [390, 1440]) {
      await p.setViewportSize({ width, height: width === 390 ? 844 : 900 })
      await p.reload()
      await snap(width + 'home')
      await click('Pause motion')
      await click('Resume motion')
      await click('Sample referrals Inspect duplicate')
      await snap(width + 'held')
      assert(await btn('Confirm draft').isDisabled())
      await p.locator('.matches button').last().click()
      assert(await btn('Confirm draft').isDisabled())
      await click('Referral 1, review')
      await click('Confirm draft')
      const download = async (name) => {
        let [file] = await Promise.all([
          p.waitForEvent('download'),
          p.getByText(name, { exact: true }).click(),
        ])
        return fs.readFileSync(await file.path(), 'utf8')
      }
      const csv = await download('Export CSV (1)')
      assert(csv.includes('R101') && !csv.includes('R103'))
      await click('Undo confirmation')
      const file = async (text) =>
        p
          .locator('input[type=file]')
          .setInputFiles({ name: 'test.csv', mimeType: 'text/csv', buffer: Buffer.from(text) })
      await file('broken')
      await p.getByRole('alert').waitFor()
      await file('referral_id,client_code,service_code\nR801,C302,RIDE')
      await p.getByText('R801').first().waitFor()
      await click('Confirm draft')
      assert((await download('Export CSV (1)')).includes('R801'))
      await click('Pilot')
      await click('Resume intake review')
      assert((await download('Export CSV (1)')).includes('R801'))
      await click('Guide')
      await click('Sample referrals Inspect duplicate')
      assert(await btn('Confirm draft').isDisabled())
      await click('Resume CSV')
      assert((await download('Export CSV (1)')).includes('R801'))
      await click('Use sample')
      await click('Guide')
      await click('With review Test the 25% goal')
      await snap(width + 'timing')
      for (let x of await p.getByRole('checkbox').all()) await x.check()
      assert((await download('Save result')).includes('Continue pilot'))
      await p.getByRole('slider').press('End')
      assert((await download('Save result')).includes('Too slow'))
      await p.locator('summary').click()
      await p.getByLabel('Manual 1', { exact: true }).fill('bad')
      assert(!(await p.getByText('Save result').count()))
      await snap(width + 'invalid')
      await p.getByLabel('Manual 1', { exact: true }).fill('200')
      assert((await download('Save result')).includes('200,38,30,90,158'))
      await click('Reset sample')
      await click('Pilot')
      await p.getByRole('slider').press('ArrowRight')
      await click('Test the 30% goal')
      await click('Pilot')
      assert((await download('Client PDF')).startsWith('%PDF'))
      await click('Guide')
      await click('Compare tasks')
      await snap(width + 'tasks')
      await click('See pilot brief')
      await snap(width + 'brief')
      await click('Try 5 sample referrals')
      await snap(width + 'draft')
      await click('Guide')
      await click('Compare tasks')
      await click('See pilot brief')
      await p.locator('summary').click()
      await p.locator('.note input').fill('Referral only')
      await click('Edit inputs')
      await click('Retype referrals has approved test records')
      await click('See pilot brief')
      await p.locator('summary').click()
      assert(!(await p.getByLabel('Engineering ticket').inputValue()).includes('Referral only'))
      await click('Your team')
      const staff = p.getByLabel('Retype referrals staff')
      const minutes = p.getByLabel('Retype referrals minutes per person')
      await staff.fill('3')
      await minutes.fill('10')
      await click('Retype referrals has approved test records')
      await click('See pilot brief')
      await p.locator('summary').click()
      await p.locator('.note input').fill('Old case')
      await click('Edit inputs')
      await staff.fill('')
      await minutes.fill('')
      assert.equal(
        await btn('Retype referrals has approved test records').getAttribute('aria-pressed'),
        'false',
      )
      await staff.fill('5')
      await minutes.fill('25')
      await click('Retype referrals has approved test records')
      await click('See pilot brief')
      await p.locator('summary').click()
      assert.equal(await p.locator('.note input').inputValue(), '')
      await click('Copy ticket')
      assert(!(await p.evaluate(() => navigator.clipboard.readText())).includes('Old case'))
      console.log('ok ' + width)
    }
    await p.reload()
    for (let width of [320, 360, 540, 541, 768, 900, 901, 1024, 1121, 1280]) {
      await p.setViewportSize({ width, height: 800 })
      for (const action of [
        'Guide',
        'Sample referrals Inspect duplicate',
        'Guide',
        'With review Test the 25% goal',
      ]) {
        await click(action)
        assert(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          action + ' @ ' + width,
        )
      }
    }
    await p.goto(url)
    console.log(
      await eval(fs.readFileSync(require('path').join(__dirname, 'timecard.browser.js'), 'utf8'))(
        p,
      ),
    )
    assert.deepEqual(err, [])
  } finally {
    await browser.close()
  }
})()
