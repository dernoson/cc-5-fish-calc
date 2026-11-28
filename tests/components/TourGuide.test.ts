import { describe, it, expect, afterEach } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import TourGuide from '../../src/components/TourGuide.vue'

const steps = [
  { target: 'one', title: '第一步', body: ['說明一'] },
  { target: 'two', title: '第二步', body: ['說明二'] },
]

let wrapper: VueWrapper | null = null

function open() {
  document.body.innerHTML = '<div data-tour="one"></div><div data-tour="two"></div>'
  wrapper = mount(TourGuide, { props: { open: true, steps }, attachTo: document.body })
  return wrapper
}

const card = () => document.querySelector('[data-testid="tour-card"]')
const click = async (id: string) => {
  ;(document.querySelector(`[data-testid="${id}"]`) as HTMLElement).click()
  await nextTick()
}
const press = async (key: string) => {
  window.dispatchEvent(new KeyboardEvent('keydown', { key }))
  await nextTick()
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
})

describe('TourGuide', () => {
  it('When opened, TourGuide shall show the first step with its place in the tour.', async () => {
    open()
    await nextTick()
    expect(card()?.textContent).toContain('第一步')
    expect(card()?.textContent).toContain('1 / 2')
    expect(document.querySelector('[data-testid="tour-spotlight"]')).not.toBeNull()
  })

  it('When next and then previous are clicked, TourGuide shall move forward a step and back.', async () => {
    open()
    await nextTick()
    await click('tour-next')
    expect(card()?.textContent).toContain('第二步')
    await click('tour-prev')
    expect(card()?.textContent).toContain('第一步')
  })

  it('When next is clicked on the last step, TourGuide shall close.', async () => {
    const w = open()
    await nextTick()
    await click('tour-next')
    expect(document.querySelector('[data-testid="tour-next"]')?.textContent).toContain('完成')
    await click('tour-next')
    expect(w.emitted('update:open')).toEqual([[false]])
  })

  it('When Escape is pressed, TourGuide shall close.', async () => {
    const w = open()
    await nextTick()
    await press('Escape')
    expect(w.emitted('update:open')).toEqual([[false]])
  })

  it('When the right arrow is pressed, TourGuide shall move to the next step.', async () => {
    open()
    await nextTick()
    await press('ArrowRight')
    expect(card()?.textContent).toContain('第二步')
  })

  it('While closed, TourGuide shall show nothing.', () => {
    document.body.innerHTML = '<div data-tour="one"></div>'
    wrapper = mount(TourGuide, { props: { open: false, steps }, attachTo: document.body })
    expect(card()).toBeNull()
  })
})
