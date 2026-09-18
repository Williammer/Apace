import { useEffect, useState, type RefObject } from 'react'

// Scroll position -> lit dots. With a ref, lit follows that element's reading progress (fraction of body crossed); otherwise whole-page scroll
export function useScrollLit(ref?: RefObject<HTMLElement | null>) {
  const [lit, setLit] = useState(0)
  useEffect(() => {
    const on = () => {
      const el = ref?.current
      let f: number
      if (el) {
        const r = el.getBoundingClientRect()
        f = (innerHeight - r.top) / Math.max(1, r.height)
      } else {
        f =
          scrollY /
          Math.max(1, document.documentElement.scrollHeight - innerHeight)
      }
      setLit(Math.round(Math.min(1, Math.max(0, f)) * 6))
    }
    on()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => {
      removeEventListener('scroll', on)
      removeEventListener('resize', on)
    }
  }, [ref])
  return lit
}
