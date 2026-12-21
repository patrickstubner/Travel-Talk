import type { ReactNode } from 'react'

/** Directional icon. Mirrored in RTL. Play, pause, mic, ticks, stars, clock and logos must not use this. */
export function DirIcon({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={className ? `dir-icon ${className}` : 'dir-icon'}>{children}</span>
}
