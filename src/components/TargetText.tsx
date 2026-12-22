import type { ReactNode } from 'react'
import { dirOf, htmlLang, type Lang } from '../domain/languages'

type TargetTextProps = {
  lang: Lang
  children: ReactNode
  as?: 'bdi' | 'p' | 'span' | 'h1'
  className?: string
  testId?: string
}

/** Target-language text with its own language and direction, isolated from the UI. */
export function TargetText({ lang, children, as = 'bdi', className, testId }: TargetTextProps) {
  const props = {
    lang: htmlLang(lang),
    dir: dirOf(lang),
    className,
    'data-testid': testId,
  }
  if (as === 'p') return <p {...props}>{children}</p>
  if (as === 'span') return <span {...props}>{children}</span>
  if (as === 'h1') return <h1 {...props}>{children}</h1>
  return <bdi {...props}>{children}</bdi>
}

/** Free text whose direction is not known in advance. */
export function AutoText({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="auto" className={className}>
      {children}
    </bdi>
  )
}

/** A number or counter, formatted for the UI language and isolated from surrounding text. */
export function IsolatedNumber({ value, lang, options }: { value: number; lang: string; options?: Intl.NumberFormatOptions }) {
  return <bdi>{new Intl.NumberFormat(lang, options).format(value)}</bdi>
}
