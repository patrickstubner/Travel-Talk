import type { Dictionary } from './type'
import { de } from './de'

const RLM = '\u200F'

function frameText(value: string): string {
  return `${RLM}[${value}]${RLM}`
}

function frameValue(value: unknown): unknown {
  if (typeof value === 'string') return frameText(value)
  if (typeof value === 'function') {
    return (...args: never[]) => {
      const result = (value as (...inner: never[]) => unknown)(...args)
      return typeof result === 'string' ? frameText(result) : result
    }
  }
  if (Array.isArray(value)) return value.map((item) => frameValue(item))
  if (value && typeof value === 'object') {
    const next: Record<string, unknown> = {}
    for (const [key, child] of Object.entries(value)) next[key] = frameValue(child)
    return next
  }
  return value
}

/** RTL pseudo copy generated from German. Dev and tests only. */
export const arXB = frameValue(de) as Dictionary
