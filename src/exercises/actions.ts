import type { Dictionary } from '../i18n/dictionary'
import type { BottomAction } from './types'

function copyOf(state: unknown): Dictionary | null {
  if (!state || typeof state !== 'object' || !('copy' in state)) return null
  const copy = (state as { copy?: unknown }).copy
  if (!copy || typeof copy !== 'object' || !('next' in copy)) return null
  return copy as Dictionary
}

/** At most one primary action. The step view draws the real buttons so the layout stays. */
export function nextAction(state: unknown): BottomAction[] {
  const copy = copyOf(state)
  if (!copy || typeof copy.next !== 'string' || copy.next.length === 0) return []
  return [{ id: 'next', label: copy.next, onClick: () => undefined, primary: true }]
}
