/** Shared rules for keyboard shortcuts. */

/** True when keys typed at `target` belong to it, e.g. a text box, a select or the time slider. */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || target.isContentEditable
}
