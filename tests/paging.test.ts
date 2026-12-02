import { expect, test } from 'bun:test'
import { dragPage, releasePage, wrapPage } from '../src/paging'

test('dragging through the first or last wonder preserves direction across the loop', () => {
  const previous = dragPage(0, 65, 100)
  expect(previous).toBe(-0.65)
  expect(wrapPage(releasePage(0, previous, 65), 8)).toBe(7)
  expect(wrapPage(releasePage(7, 7.65, -65), 8)).toBe(0)
})

test('a swipe wider than a museum card stays on the page it will settle on', () => {
  const shown = dragPage(9999, -490, 180)
  expect(shown).toBe(10000)
  expect(releasePage(9999, shown, -490)).toBe(shown)
})

test('an interrupted settle resumes at the visible fraction and can reverse direction', () => {
  expect(dragPage(0.75, 0, 200)).toBe(0.75)
  const shown = dragPage(0.75, 80, 200)
  expect(shown).toBeCloseTo(0.35)
  expect(releasePage(0.75, shown, 80)).toBe(0)
  expect(releasePage(0, -0.1, 10)).toBeCloseTo(0)
})
