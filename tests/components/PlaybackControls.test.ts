import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import PlaybackControls from '../../src/components/PlaybackControls.vue'

afterEach(() => {
  vi.useRealTimers()
})

const range = { minTick: 10, maxTick: 20 }

describe('PlaybackControls', () => {
  it('When next is clicked, PlaybackControls shall emit update:tick with the following tick.', async () => {
    const w = mount(PlaybackControls, { props: { tick: 12, ...range } })
    await w.get('[data-testid="next"]').trigger('click')
    expect(w.emitted('update:tick')).toEqual([[13]])
  })

  it('When previous is clicked, PlaybackControls shall emit update:tick with the preceding tick.', async () => {
    const w = mount(PlaybackControls, { props: { tick: 12, ...range } })
    await w.get('[data-testid="prev"]').trigger('click')
    expect(w.emitted('update:tick')).toEqual([[11]])
  })

  it('PlaybackControls shall label its buttons 重設, 上一 tick, 播放 and 下一 tick.', () => {
    const w = mount(PlaybackControls, { props: { tick: 12, ...range } })
    expect(w.get('[data-testid="reset"]').attributes('aria-label')).toBe('重設')
    expect(w.get('[data-testid="prev"]').attributes('aria-label')).toBe('上一 tick')
    expect(w.get('[data-testid="play"]').attributes('aria-label')).toBe('播放')
    expect(w.get('[data-testid="next"]').attributes('aria-label')).toBe('下一 tick')
  })

  it('While playing, PlaybackControls shall label the play button 暫停.', async () => {
    vi.useFakeTimers()
    const w = mount(PlaybackControls, { props: { tick: 12, ...range } })
    await w.get('[data-testid="play"]').trigger('click')
    expect(w.get('[data-testid="play"]').attributes('aria-label')).toBe('暫停')
  })

  it('When reset is clicked, PlaybackControls shall emit update:tick with the first tick.', async () => {
    const w = mount(PlaybackControls, { props: { tick: 15, ...range } })
    await w.get('[data-testid="reset"]').trigger('click')
    expect(w.emitted('update:tick')).toEqual([[10]])
  })

  it('When reset is clicked while playing, PlaybackControls shall stop playing.', async () => {
    vi.useFakeTimers()
    const w = mount(PlaybackControls, { props: { tick: 12, ...range, intervalMs: 10 } })
    await w.get('[data-testid="play"]').trigger('click')
    await w.get('[data-testid="reset"]').trigger('click')
    vi.advanceTimersByTime(100)
    expect(w.emitted('update:tick')).toEqual([[10]])
  })

  it('PlaybackControls shall not show the current tick or the last tick.', () => {
    const w = mount(PlaybackControls, { props: { tick: 12, ...range } })
    expect(w.text()).not.toMatch(/12|20/)
  })

  it('While at the first tick, PlaybackControls shall disable previous.', () => {
    const w = mount(PlaybackControls, { props: { tick: 10, ...range } })
    expect(w.get('[data-testid="prev"]').attributes('disabled')).toBeDefined()
  })

  it('While at the last tick, PlaybackControls shall disable next.', () => {
    const w = mount(PlaybackControls, { props: { tick: 20, ...range } })
    expect(w.get('[data-testid="next"]').attributes('disabled')).toBeDefined()
  })

  it("When the slider is moved, PlaybackControls shall emit update:tick with the slider's value.", async () => {
    const w = mount(PlaybackControls, { props: { tick: 10, ...range } })
    await w.get('input[type="range"]').setValue('17')
    expect(w.emitted('update:tick')).toEqual([[17]])
  })

  it('While playing, PlaybackControls shall advance one tick per interval.', async () => {
    vi.useFakeTimers()
    const w = mount(PlaybackControls, { props: { tick: 12, ...range, intervalMs: 10 } })
    await w.get('[data-testid="play"]').trigger('click')
    vi.advanceTimersByTime(30)
    expect(w.emitted('update:tick')).toEqual([[13], [14], [15]])
  })

  it('PlaybackControls shall play at 30 ticks per second by default.', async () => {
    vi.useFakeTimers()
    const w = mount(PlaybackControls, { props: { tick: 10, minTick: 0, maxTick: 100 } })
    await w.get('[data-testid="play"]').trigger('click')
    vi.advanceTimersByTime(1000)
    expect(w.emitted('update:tick')!.length).toBe(30)
  })

  it('When play reaches the last tick, PlaybackControls shall stop emitting.', async () => {
    vi.useFakeTimers()
    const w = mount(PlaybackControls, { props: { tick: 20, ...range, intervalMs: 10 } })
    await w.get('[data-testid="play"]').trigger('click')
    vi.advanceTimersByTime(100)
    expect(w.emitted('update:tick')).toBeUndefined()
  })
})
