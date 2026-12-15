async (page) => {
  const tasks = ['Retype referrals', 'Copy visit logs', 'Check visit counts']
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const assert = (condition, message) => {
    if (!condition) throw new Error(message)
  }
  const slip = page.locator('.slip')
  const title = slip.locator('.slip-head')
  const ticket = page.getByLabel('Engineering ticket')
  const results = []

  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.reload()
    const comparison = await page.locator('.comparison').innerText()
    assert(
      comparison.includes('0.4 of a full-time role') && comparison.includes('2 full-time roles'),
      'Weekly and daily totals must be clear before interaction',
    )
    const quote = await page.locator('blockquote').textContent()
    assert(
      quote.includes('one hour per person per week') && quote.includes('nearly two full-time positions'),
      'Missing guide excerpt',
    )
    assert((await slip.locator('.stamp').textContent()) === '0.4 roles', 'Wrong weekly estimate')
    assert((await slip.locator('.punches .filled').count()) === 2, 'Weekly days')
    assert((await slip.locator('.per-week').textContent()) === 'Each mark = 7.5h', 'Unclear scale')
    await click('1 hour per day')
    assert((await slip.locator('.punches .filled').count()) === 10, 'Daily days')
    assert((await page.locator('h1').innerText()).includes('75 hours a week'), 'Daily total')
    assert((await slip.locator('.stamp').textContent()) === '2 roles', 'Wrong daily estimate')
    await click('1 hour per week')
    await page.locator('.assumption summary').click()
    assert(
      (await page.locator('.assumption').innerText()).includes(
        'Assuming 52 weeks a year and 5 equal workdays',
      ),
      'Missing workweek assumptions',
    )
    await click('Compare tasks')
    assert((await title.textContent()) === 'Sample week', 'Unmarked sample week')
    const table = await page.locator('.task-label').allTextContents()
    const printed = await slip.locator('.job span').allTextContents()
    assert(
      tasks.every((task, i) => table[i] === task && printed[i] === task),
      'Task label mismatch',
    )
    for (const task of tasks) {
      await click('See pilot brief')
      // Check the paper itself, even when the heading outside it also says Sample.
      const marked = await slip.evaluate(async (paper) => {
        const label = () => paper.querySelector('.slip-head')?.textContent === 'Sample goal'
        const moving = paper.parentElement.getAnimations({ subtree: true })
        const start = label()
        await Promise.all(moving.map((a) => a.finished))
        return start && label()
      })
      assert(
        marked && (await slip.locator('.pilot-task').textContent()) === task,
        'Missing sample or task on pilot receipt',
      )
      const slider = page.getByRole('slider')
      const initial = Number(await slider.inputValue())
      await slider.press('ArrowRight')
      const focusClear = await slider.evaluate((el) => {
        const style = getComputedStyle(el)
        const ink = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
        const aside = document.querySelector('.goal + .aside')
        return (
          el.matches(':focus-visible') &&
          style.outlineStyle !== 'none' &&
          aside.getBoundingClientRect().top > el.getBoundingClientRect().bottom + ink
        )
      })
      assert(
        focusClear && Number(await slider.inputValue()) > initial,
        'Slider focus overlaps time back',
      )
      await slider.press('ArrowLeft')
      await page.locator('summary').click()
      const draft = await ticket.inputValue()
      assert(
        draft.includes('Sample nonprofit') && draft.includes('Task · ' + task + ' |'),
        'Ticket label mismatch',
      )
      if (task === tasks[0]) {
        await page.getByRole('button', { name: /Try .* sample referrals/ }).click()
        await page.locator('summary').click()
        const help = await page.locator('details').innerText()
        assert(
          help.includes('unquoted fields') && help.includes('4 KB (4,096 bytes)'),
          'Incomplete CSV guidance',
        )
        await click('Pilot')
      }
      await click('Edit inputs')
      await click(task + ' has approved test records')
    }

    await click('Your team')
    await page.getByLabel(tasks[0] + ' staff').fill('1')
    await click(tasks[0] + ' has approved test records')
    for (const [period, value] of [
      ['week', '2400'],
      ['day', '480'],
    ]) {
      await page.getByLabel(tasks[0] + ' frequency').selectOption(period)
      await page.getByLabel(tasks[0] + ' minutes per person').fill(value)
      await click('See pilot brief')
      assert(
        (await title.textContent()) === 'Your goal' &&
          (await slip.locator('b').first().textContent()) === '40h',
        'Wrong team baseline',
      )
      await page.locator('summary').click()
      const draft = await ticket.inputValue()
      assert(
        draft.includes('40h to 30h') &&
          draft.includes('5 workdays per week') &&
          draft.includes('Weekly totals as entered'),
        'Wrong ticket week',
      )
      await click('Edit inputs')
    }
    results.push(width)
  }
  return results
}
