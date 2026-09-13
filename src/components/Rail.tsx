import { useEffect, useState, type RefObject } from 'react'
import { useNavigate } from '@tanstack/react-router'

// 左缘纵向位置轨（v2-01 深潜者捐赠）：讀 标记（点击回首页）+ 位置点轴 + SRL 脚注，≥880px 才出现
// lit：已点亮的点数（0–6），由所在页的滚动/阅读位置换算；点轴与脚注为纯装饰，aria-hidden
export function Rail({ lit = 0 }: { lit?: number }) {
  const navigate = useNavigate()
  return (
    <aside className="rail">
      <button type="button" className="mark" aria-label="回到训练台" onClick={() => void navigate({ to: '/' })}>讀</button>
      <div className="axis" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} className={i < lit ? 'on' : ''} style={{ top: `${6 + i * 17}%` }} />
        ))}
      </div>
      <div className="foot" aria-hidden="true">SRL</div>
    </aside>
  )
}

// 滚动位置 → 点亮点数。给 ref 时按该元素的阅读进度计（正文穿过视口的比例），否则按整页滚动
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
        f = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)
      }
      setLit(Math.round(Math.min(1, Math.max(0, f)) * 6))
    }
    on()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on) }
  }, [ref])
  return lit
}
