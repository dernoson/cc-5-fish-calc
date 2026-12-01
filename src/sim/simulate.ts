/** Runs a scenario through the fish rules and records a frame at every tick where something happens. */
import type { Frame, Trace } from '../trace/types'
import type { Scenario } from '../scenario/scenario'
import { Simulation } from './engine'

/** Ticks simulated past the last input, since stuck fish retry forever. */
export const DEFAULT_HORIZON = 600

/** Simulates `scenario` until `horizon` ticks after its last input; `ySealed: false` takes Y's 兵 away. */
export function simulate(
  scenario: Scenario,
  horizon = DEFAULT_HORIZON,
  options: { ySealed?: boolean } = {},
): Trace {
  const sim = Simulation.from(scenario, { ySealed: options.ySealed ?? true })
  const end = sim.lastInputTick + horizon
  const frames: Frame[] = []
  for (let t = sim.nextTick(); t !== null && t <= end; t = sim.nextTick()) {
    const events = sim.step()!
    frames.push({ tick: sim.tick, cells: sim.cells(), enemies: sim.enemies(), events })
  }
  return { title: '模擬', description: '', assumptions: [], frames }
}
