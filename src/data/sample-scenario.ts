/** The inputs of the four-fish example from plan 0002: the page's default scenario. */
import type { Scenario } from '../scenario/scenario'

export const sampleScenario: Scenario = {
  version: 1,
  fish: [
    { id: 'F1', enterTick: 0 },
    { id: 'F2', enterTick: 150 },
    { id: 'F3', enterTick: 420 },
    { id: 'F4', enterTick: 520 },
  ],
  placeSoldier: [
    { tick: 128, cell: 'B' },
    { tick: 480, cell: 'B' },
  ],
  removeSoldier: [{ tick: 135, cell: 'B' }],
  notes: [],
}
