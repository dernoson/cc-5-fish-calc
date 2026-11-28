import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import PlaybackControls from '../../src/components/PlaybackControls.vue'

afterEach(() => {
  vi.useRealTimers()
})

describe('PlaybackControls', () => {
  it('When next is clicked, PlaybackControls shall emit update:index with the following index.', async () => {
    const w = mount(PlaybackControls, { props: { index: 2, count: 5 } })
    await w.get('[data-testid="next"]').trigger('click')
    expect(w.emitted('update:index')).toEqual([[3]])
  })

  it('When previous is clicked, PlaybackControls shall emit update:index with the preceding index.', async () => {
    const w = mount(PlaybackControls, { props: { index: 2, count: 5 } })
    await w.get('[data-testid="prev"]').trigger('click')
    expect(w.emitted('update:index')).toEqual([[1]])
  })

  it('PlaybackControls shall label its buttons 上一事件, 播放 and 下一事件.', () => {
    const w = mount(PlaybackControls, { props: { index: 2, count: 5 } })
    expect(w.get('[data-testid="prev"]').attributes('aria-label')).toBe('上一事件')
    expect(w.get('[data-testid="play"]').attributes('aria-label')).toBe('播放')
    expect(w.get('[data-testid="next"]').attributes('aria-label')).toBe('下一事件')
  })

  it('While playing, PlaybackControls shall label the play button 暫停.', async () => {
    vi.useFakeTimers()
    const w = mount(PlaybackControls, { props: { index: 1, count: 5 } })
    await w.get('[data-testid="play"]').trigger('click')
    expect(w.get('[data-testid="play"]').attributes('aria-label')).toBe('暫停')
  })

  it('When reset is clicked, PlaybackControls shall emit update:index with 0.', async () => {
    const w = mount(PlaybackControls, { props: { index: 3, count: 5 } })
    expect(w.get('[data-testid="reset"]').attributes('aria-label')).toBe('重設')
    await w.get('[data-testid="reset"]').trigger('click')
    expect(w.emitted('update:index')).toEqual([[0]])
  })

  it('When reset is clicked while playing, PlaybackControls shall stop playing.', async () => {
    vi.useFakeTimers()
    const w = mount(PlaybackControls, { props: { index: 1, count: 5, intervalMs: 100 } })
    await w.get('[data-testid="play"]').trigger('click')
    await w.get('[data-testid="reset"]').trigger('click')
    vi.advanceTimersByTime(500)
    expect(w.emitted('update:index')).toEqual([[0]])
  })

  it('While at the first frame, PlaybackControls shall disable previous.', () => {
    const w = mount(PlaybackControls, { props: { index: 0, count: 5 } })
    expect(w.get('[data-testid="prev"]').attributes('disabled')).toBeDefined()
  })

  it('While at the last frame, PlaybackControls shall disable next.', () => {
    const w = mount(PlaybackControls, { props: { index: 4, count: 5 } })
    expect(w.get('[data-testid="next"]').attributes('disabled')).toBeDefined()
  })

  it("When the slider is moved, PlaybackControls shall emit update:index with the slider's value.", async () => {
    const w = mount(PlaybackControls, { props: { index: 0, count: 5 } })
    await w.get('input[type="range"]').setValue('3')
    expect(w.emitted('update:index')).toEqual([[3]])
  })

  it('While playing, PlaybackControls shall emit the following index once per interval.', async () => {
    vi.useFakeTimers()
    const w = mount(PlaybackControls, { props: { index: 1, count: 5, intervalMs: 100 } })
    await w.get('[data-testid="play"]').trigger('click')
    vi.advanceTimersByTime(100)
    expect(w.emitted('update:index')).toEqual([[2]])
  })

  it('When play reaches the last frame, PlaybackControls shall stop emitting.', async () => {
    vi.useFakeTimers()
    const w = mount(PlaybackControls, { props: { index: 4, count: 5, intervalMs: 100 } })
    await w.get('[data-testid="play"]').trigger('click')
    vi.advanceTimersByTime(500)
    expect(w.emitted('update:index')).toBeUndefined()
  })
})
