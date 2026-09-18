// Row-level ⓘ: hover or keyboard-focus opens the explanation as a pure-CSS tooltip.
// Deliberately NOT Base UI Tooltip: the app applies a desktop-wide CSS zoom (html
// zoom: var(--z)) that floating-ui's anchor math doesn't know about, so portaled
// popups land far off their anchors; a CSS-positioned tooltip is zoom-proof.
export function Hint({ text }: { text: string }) {
  return (
    <span className="ds-hint-ic" tabIndex={0} role="note" aria-label={text}>
      <svg width="12" height="12" viewBox="0 0 13 13" aria-hidden="true">
        <circle
          cx="6.5"
          cy="6.5"
          r="5.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <rect
          x="5.9"
          y="5.6"
          width="1.2"
          height="4"
          rx="0.6"
          fill="currentColor"
        />
        <circle cx="6.5" cy="3.7" r="0.8" fill="currentColor" />
      </svg>
      <span className="ds-tip">{text}</span>
    </span>
  )
}
