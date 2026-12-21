import { useDirection } from './use-direction'

/** Horizontal swipe. In RTL, a swipe toward the start (right) means next. */
export function swipeGoesNext(deltaX: number, dir: 'ltr' | 'rtl'): boolean {
  return dir === 'rtl' ? deltaX > 0 : deltaX < 0
}

export function useSwipeNext(onNext: () => void, onPrev: () => void) {
  const dir = useDirection()
  return {
    onPointerUp(startX: number, endX: number) {
      const delta = endX - startX
      if (Math.abs(delta) < 40) return
      if (swipeGoesNext(delta, dir)) onNext()
      else onPrev()
    },
  }
}
