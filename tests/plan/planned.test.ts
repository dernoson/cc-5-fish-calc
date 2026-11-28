import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { plan } from '../../src/plan/planner'
import { clearPlanned, updateAction } from '../../src/scenario/edit'
import { parseScenario, serializeScenario, type Scenario } from '../../src/scenario/scenario'
import { simulate } from '../../src/sim/simulate'
import { sampleScenario } from '../../src/data/sample-scenario'
import PlannerControl from '../../src/components/PlannerControl.vue'
import EventLog from '../../src/components/EventLog.vue'

const base: Scenario = { ...sampleScenario, forbidPlace: [], forbidRemove: [] }
const planned = plan(base).scenario
const flagged = (s: Scenario) =>
  [...s.placeSoldier, ...s.removeSoldier].filter((a) => a.planned).length

describe('planned marks', () => {
  it('plan shall mark every action it adds as planned.', () => {
    const r = plan(base)
    expect(r.added.length).toBeGreaterThan(0)
    expect(flagged(r.scenario)).toBe(r.added.length)
  })

  it('When planning again, plan shall replace the planned actions instead of keeping them.', () => {
    const again = plan(planned)
    expect(flagged(again.scenario)).toBe(flagged(planned))
    expect(again.scenario.placeSoldier.length + again.scenario.removeSoldier.length).toBe(
      planned.placeSoldier.length + planned.removeSoldier.length,
    )
  })

  it("plan shall keep the user's own actions alongside its planned ones.", () => {
    const own = {
      ...base,
      placeSoldier: [{ tick: 3000, cell: 'A' as const }],
      removeSoldier: [{ tick: 3100, cell: 'A' as const }],
    }
    const r = plan(own)
    expect(r.scenario.placeSoldier[0]).toEqual({ tick: 3000, cell: 'A' })
    expect(r.scenario.removeSoldier[0]).toEqual({ tick: 3100, cell: 'A' })
  })

  it('parseScenario shall read back the planned marks that serializeScenario writes.', () => {
    expect(parseScenario(serializeScenario(planned))).toEqual({ ok: true, scenario: planned })
  })

  it('If planned is not a boolean, then parseScenario shall report its path.', () => {
    const r = parseScenario(
      JSON.stringify({ ...base, placeSoldier: [{ tick: 1, cell: 'B', planned: 'yes' }] }),
    )
    expect(!r.ok && r.error).toContain('placeSoldier[0].planned')
  })

  it('clearPlanned shall remove every planned action and nothing else.', () => {
    const own = {
      ...planned,
      placeSoldier: [{ tick: 3000, cell: 'A' as const }, ...planned.placeSoldier],
    }
    const s = clearPlanned(own)
    expect(s.placeSoldier).toEqual([{ tick: 3000, cell: 'A' }])
    expect(s.removeSoldier).toEqual([])
  })

  it('When a planned action is edited, updateAction shall make it a user action.', () => {
    const s = updateAction(planned, { type: 'place', index: 0 }, { tick: 4000, cell: 'C' })
    expect(s.placeSoldier[0]).toEqual({ tick: 4000, cell: 'C' })
  })

  it('simulate shall mark the events of planned actions as planned.', () => {
    const events = simulate(planned).frames.flatMap((f) => f.events)
    const soldier = events.filter((e) => e.kind === 'place' || e.kind === 'remove')
    expect(soldier.length).toBeGreaterThan(0)
    expect(soldier.every((e) => 'planned' in e && e.planned)).toBe(true)
  })

  it('EventLog shall tag the rows of planned actions as 規劃.', () => {
    const w = mount(EventLog, { props: { frames: simulate(planned).frames, index: 0 } })
    const rows = w.findAll('[data-testid="event"]').filter((r) => r.text().includes('玩家'))
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => r.find('[data-testid="planned-tag"]').exists())).toBe(true)
  })

  it('When the clear button is clicked, PlannerControl shall emit the scenario without planned actions.', async () => {
    const w = mount(PlannerControl, { props: { scenario: planned } })
    await w.get('[data-testid="plan-clear"]').trigger('click')
    const s = w.emitted('update:scenario')![0]![0] as Scenario
    expect(flagged(s)).toBe(0)
  })

  it('While there are no planned actions, PlannerControl shall disable the clear button.', () => {
    const w = mount(PlannerControl, { props: { scenario: base } })
    expect(w.get('[data-testid="plan-clear"]').attributes('disabled')).toBeDefined()
  })
})
