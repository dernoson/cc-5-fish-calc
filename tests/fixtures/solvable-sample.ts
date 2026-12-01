/** The sample input without its 6500–7000 禁止下兵, which the planner finds a plan for. */
import { sampleScenario } from '../../src/data/sample-scenario'
import type { Scenario } from '../../src/scenario/scenario'

export const solvableSample: Scenario = {
  ...sampleScenario,
  forbidPlace: sampleScenario.forbidPlace.filter((l) => l.from !== 6500),
}
