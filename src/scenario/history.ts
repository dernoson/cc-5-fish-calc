/** Undo and redo over whole values: the steps before the present one, and the ones undone after it. */
export class History<T> {
  private past: T[] = []
  private future: T[] = []

  constructor(public present: T) {}

  get canUndo(): boolean {
    return this.past.length > 0
  }

  get canRedo(): boolean {
    return this.future.length > 0
  }

  /** Makes `next` the present; the steps that could have been redone are dropped. */
  commit(next: T): void {
    this.past.push(this.present)
    this.present = next
    this.future = []
  }

  /** Goes back one step, if there is one. */
  undo(): void {
    const prev = this.past.pop()
    if (prev === undefined) return
    this.future.push(this.present)
    this.present = prev
  }

  /** Goes forward again over one undone step, if there is one. */
  redo(): void {
    const next = this.future.pop()
    if (next === undefined) return
    this.past.push(this.present)
    this.present = next
  }

  /** Makes `next` the present with nothing left to undo or redo. */
  reset(next: T): void {
    this.past = []
    this.future = []
    this.present = next
  }
}
