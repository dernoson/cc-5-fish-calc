/** The page's default scenario: five fish entering at the ticks the user gave, no player actions, and a few demo limits for the planner. */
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
  forbidPlace: [
    { from: 5200, to: 5400 },
    { from: 6500, to: 7000 },
  ],
  forbidRemove: [{ from: 5500, to: 5700 }],
}
