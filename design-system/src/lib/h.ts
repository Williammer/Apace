// Minimal DOM helper (the training stage renders via direct ref writes, bypassing React — plan red line 1)
type Props = Record<string, string | number | boolean | undefined | null>

export function h(
  tag: string,
  props?: Props | null,
  ...kids: unknown[]
): HTMLElement {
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
    if (k == null || typeof k === 'boolean') continue
    if (k instanceof Node) e.append(k)
    else if (typeof k === 'string' || typeof k === 'number')
      e.append(document.createTextNode(String(k)))
    else throw new Error(`h(): unsupported child of type ${typeof k}`) // an object here would have silently rendered "[object Object]"
  }
}
