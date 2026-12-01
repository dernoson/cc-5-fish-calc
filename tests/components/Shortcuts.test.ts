import { describe, it, expect, afterEach } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import App from '../../src/App.vue'

let w: VueWrapper | null = null
const app = () => (w = mount(App, { attachTo: document.body }))
const key = async (k: string, opts: KeyboardEventInit = {}, target: EventTarget = window) => {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...opts }),
  )
  await nextTick()
}
const tick = () => w!.get('[data-testid="tick"]').text()
const enemies = () => w!.findAll('[data-enemy]').map((r) => r.attributes('data-enemy'))
const limits = () => w!.findAll('[data-testid="limit"]').length

afterEach(() => {
  w?.unmount()
  w = null
  document.body.innerHTML = ''
})

/** These mount the whole page, which is slow while the planner tests run alongside. */
const SLOW = { timeout: 20000 }

describe('keyboard shortcuts', SLOW, () => {
  it('When the right arrow or D is pressed, the page shall move forward one tick.', async () => {
    app()
    await key('ArrowRight')
    expect(tick()).toBe('109:15')
    await key('d')
    expect(tick()).toBe('109:16')
  })

  it('When W is pressed, the page shall not move the replay.', async () => {
    app()
    await key('w')
    expect(tick()).toBe('109:14')
  })

  it('When R is pressed, the page shall stop playing and go back to the first tick.', async () => {
    app()
    await key('ArrowRight')
    await key(' ')
    await key('r')
    expect(tick()).toBe('109:14')
    expect(w!.get('[data-testid="play"]').attributes('aria-label')).toBe('播放')
  })

  it('When the left arrow or A is pressed, the page shall move back one tick.', async () => {
    app()
    await key('ArrowRight')
    await key('ArrowRight')
    await key('ArrowLeft')
    expect(tick()).toBe('109:15')
    await key('a')
    expect(tick()).toBe('109:14')
  })

  it('When space is pressed, the page shall start or stop playing.', async () => {
    app()
    await key(' ')
    expect(w!.get('[data-testid="play"]').attributes('aria-label')).toBe('暫停')
    await key(' ')
    expect(w!.get('[data-testid="play"]').attributes('aria-label')).toBe('播放')
  })

  it('While typing in a text box, the page shall not take the keys as shortcuts.', async () => {
    app()
    const input = w!.get('[data-testid="add-tick"]').element as HTMLInputElement
    input.focus()
    await key('ArrowRight', {}, input)
    await key('d', {}, input)
    expect(tick()).toBe('109:14')
  })

  it('While the tutorial is open, the page shall not move the replay on arrow keys.', async () => {
    app()
    await w!.get('[data-testid="tour-start"]').trigger('click')
    await key('ArrowRight')
    expect(tick()).toBe('109:14')
  })
})

describe('undo and redo', SLOW, () => {
  it('When an event-list deletion is undone and redone, the page shall bring the fish back and remove it again.', async () => {
    app()
    const entry = w!.findAll('[data-testid="event"]').find((r) => r.text().includes('F5 進場'))!
    await entry.get('[data-testid="delete"]').trigger('click')
    expect(enemies()).not.toContain('F5')
    await key('z', { ctrlKey: true })
    expect(enemies()).toContain('F5')
    await key('y', { ctrlKey: true })
    expect(enemies()).not.toContain('F5')
  })

  it('When a limit deletion is undone, the page shall restore the limit.', async () => {
    app()
    const before = limits()
    await w!.findAll('[data-testid="limit-delete"]')[0]!.trigger('click')
    expect(limits()).toBe(before - 1)
    await key('z', { metaKey: true })
    expect(limits()).toBe(before)
  })

  it('After an auto plan, undo shall not take the plan back.', async () => {
    app()
    // An edit before the plan, so undo has something to go back to: delete the 6500–7000 禁止下兵,
    // without which the planner finds a plan for the sample.
    await w!.findAll('[data-testid="limit-delete"]')[1]!.trigger('click')
    await w!.get('[data-testid="plan"]').trigger('click')
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 50))
    await nextTick()
    const tags = w!.findAll('[data-testid="planned-tag"]').length
    expect(tags).toBeGreaterThan(0)
    await key('z', { ctrlKey: true })
    expect(w!.findAll('[data-testid="planned-tag"]').length).toBe(tags)
  })
})
