// 极简 DOM 助手（训练舞台走 ref 直写，不经 React —— 见 plan 红线 1）
type Props = Record<string, unknown>

export function h(tag: string, props?: Props | null, ...kids: unknown[]): HTMLElement {
  const e = document.createElement(tag)
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue
      if (k === 'class') e.className = v as string
      else if (k === 'style') e.style.cssText = v as string
      else e.setAttribute(k, String(v))
    }
  }
  append(e, kids)
  return e
}

function append(e: HTMLElement, kids: unknown[]): void {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue
    e.append(k instanceof Node ? k : document.createTextNode(String(k)))
  }
}
