/** The page's default scenario: five fish entering at the ticks the user gave, no player actions. */
import type { Scenario } from '../scenario/scenario'

export const sampleScenario: Scenario = {
  version: 1,
  fish: [
    { id: 'F1', enterTick: 3285 },
    { id: 'F2', enterTick: 4245 },
    { id: 'F3', enterTick: 5310 },
    { id: 'F4', enterTick: 6585 },
    { id: 'F5', enterTick: 6785 },
  ],
  placeSoldier: [],
  removeSoldier: [],
  notes: [],
  forbidPlace: [],
  forbidRemove: [],
}
