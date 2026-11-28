import { describe, it, expect } from 'vitest'
import { parseScenario, serializeScenario } from '../../src/scenario/scenario'
import { sampleScenario } from '../../src/data/sample-scenario'

const valid = {
  version: 1,
  fish: [{ id: 'F1', enterTick: 0 }],
  placeSoldier: [{ tick: 3, cell: 'B' }],
  removeSoldier: [],
  notes: [{ tick: 4, text: 'hi' }],
  forbidPlace: [{ from: 10, to: 20 }],
  forbidRemove: [],
}

const errorOf = (value: unknown) => {
  const r = parseScenario(JSON.stringify(value))
  return r.ok ? null : r.error
}

describe('parseScenario', () => {
  it('parseScenario shall accept a well-formed scenario and return it.', () => {
    expect(parseScenario(JSON.stringify(valid))).toEqual({ ok: true, scenario: valid })
  })

  it('If the text is not JSON, then parseScenario shall report a JSON error.', () => {
    const r = parseScenario('{')
    expect(r.ok).toBe(false)
    expect(!r.ok && r.error).toContain('JSON')
  })

  it('If version is not 1, then parseScenario shall report the version field.', () => {
    expect(errorOf({ ...valid, version: 2 })).toContain('version')
  })

  it('If an enterTick is not a non-negative integer, then parseScenario shall report its path.', () => {
    expect(errorOf({ ...valid, fish: [{ id: 'F1', enterTick: -1 }] })).toContain(
      'fish[0].enterTick',
    )
    expect(errorOf({ ...valid, fish: [{ id: 'F1', enterTick: 1.5 }] })).toContain(
      'fish[0].enterTick',
    )
  })

  it('If two fish share an id, then parseScenario shall report the duplicate.', () => {
    const fish = [
      { id: 'F1', enterTick: 0 },
      { id: 'F1', enterTick: 5 },
    ]
    expect(errorOf({ ...valid, fish })).toContain('fish[1].id')
  })

  it('If a soldier action names a cell other than A, B or C, then parseScenario shall report its path.', () => {
    expect(errorOf({ ...valid, removeSoldier: [{ tick: 1, cell: 'D' }] })).toContain(
      'removeSoldier[0].cell',
    )
  })

  it('If notes is missing, then parseScenario shall read it as an empty list.', () => {
    const rest: Record<string, unknown> = { ...valid }
    delete rest.notes
    const r = parseScenario(JSON.stringify(rest))
    expect(r.ok && r.scenario.notes).toEqual([])
  })

  it('If the forbidden intervals are missing, then parseScenario shall read them as empty lists.', () => {
    const rest: Record<string, unknown> = { ...valid }
    delete rest.forbidPlace
    delete rest.forbidRemove
    const r = parseScenario(JSON.stringify(rest))
    expect(r.ok && [r.scenario.forbidPlace, r.scenario.forbidRemove]).toEqual([[], []])
  })

  it('If an interval ends before it starts, then parseScenario shall report its path.', () => {
    expect(errorOf({ ...valid, forbidRemove: [{ from: 9, to: 3 }] })).toContain('forbidRemove[0]')
  })

  it('If a note has no text, then parseScenario shall report its path.', () => {
    expect(errorOf({ ...valid, notes: [{ tick: 1 }] })).toContain('notes[0].text')
  })

  it('If a required list is missing, then parseScenario shall report it.', () => {
    const rest: Record<string, unknown> = { ...valid }
    delete rest.placeSoldier
    expect(errorOf(rest)).toContain('placeSoldier')
  })
})

describe('serializeScenario', () => {
  it('parseScenario shall read back what serializeScenario writes.', () => {
    expect(parseScenario(serializeScenario(sampleScenario))).toEqual({
      ok: true,
      scenario: sampleScenario,
    })
  })
})
