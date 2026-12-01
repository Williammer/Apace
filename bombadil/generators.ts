import {
  actions,
  extract,
  registerCustomAction,
  weighted,
  type ActionTemplate,
} from '@antithesishq/bombadil/browser'
import {
  back,
  clicks,
  forward,
  inputs,
  reload,
  scroll,
  waitOnce,
} from '@antithesishq/bombadil/browser/defaults/actions'
import {
  CJK_BOOK_TXT,
  CORRUPT_PDF,
  ENGLISH_BOOK_TXT,
  RICH_BOOK_EPUB,
  SHORT_DRILL_TXT,
  TOO_SHORT_TXT,
  type BookFixturePayload,
} from './book-fixtures.ts'
import { librarySnap, readerSnap, stageSnap } from './extractors.ts'

const BOOTSTRAP_BUNDLE: BookFixturePayload[] = [
  SHORT_DRILL_TXT,
  CJK_BOOK_TXT,
  ENGLISH_BOOK_TXT,
  RICH_BOOK_EPUB,
]

const VALID_BOOK_BUNDLES: BookFixturePayload[][] = [
  [SHORT_DRILL_TXT],
  [CJK_BOOK_TXT],
  [ENGLISH_BOOK_TXT],
  [RICH_BOOK_EPUB],
]

const EDGE_CASE_BUNDLES: BookFixturePayload[][] = [
  [TOO_SHORT_TXT],
  [CORRUPT_PDF],
  [TOO_SHORT_TXT, SHORT_DRILL_TXT],
]

const injectBookFiles = registerCustomAction(
  'injectBookFiles',
  async (
    document,
    window,
    payloads: BookFixturePayload[],
    via: 'input' | 'drop',
  ) => {
    const dt = new DataTransfer()
    for (const item of payloads) {
      const part: BlobPart = item.base64
        ? Uint8Array.from(window.atob(item.content), (c) => c.charCodeAt(0))
        : item.content
      dt.items.add(new File([part], item.name, { type: item.mime }))
    }
    if (via === 'drop') {
      const root = document.querySelector('.vc-root')
      root?.dispatchEvent(
        new DragEvent('drop', {
          bubbles: true,
          cancelable: true,
          dataTransfer: dt,
        }),
      )
    } else {
      const input = document.querySelector(
        'input[type="file"]',
      ) as HTMLInputElement | null
      if (!input) return
      input.files = dt.files
      input.dispatchEvent(new Event('change', { bubbles: true }))
    }
    const deadline = window.performance.now() + 1800
    await new Promise((r) => window.setTimeout(r, 80))
    while (
      document.querySelector('.vc-load') !== null &&
      window.performance.now() < deadline
    ) {
      await new Promise((r) => window.setTimeout(r, 50))
    }
  },
)

const editNumericField = registerCustomAction(
  'editNumericField',
  async (document, _window, idx: number, rawValue: string) => {
    const fields = document.querySelectorAll('.vc-num input')
    const el = fields[idx] as HTMLInputElement | undefined
    if (!el) return
    el.focus()
    el.select()
    if (rawValue === '') {
      document.execCommand('delete')
    } else {
      document.execCommand('insertText', false, rawValue)
    }
    el.dispatchEvent(new Event('change', { bubbles: true }))
    el.blur()
  },
)

const openBookmarkedReaderUrl = registerCustomAction(
  'openBookmarkedReaderUrl',
  async (_document, window, bookId: string) => {
    window.history.pushState({}, '', `/read?book=${encodeURIComponent(bookId)}`)
    window.dispatchEvent(new PopStateEvent('popstate'))
    await new Promise((r) => window.setTimeout(r, 60))
  },
)

const domTargets = extract((state) => {
  const doc = state.document
  const pointOf = (sel: string) => {
    const el = doc.querySelector(sel)
    if (!el) return null
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) return null
    return {
      x: Math.round(r.left + r.width / 2),
      y: Math.round(r.top + r.height / 2),
    }
  }

  const fileTriggerRects = Array.from(doc.querySelectorAll('.lib-imp')).map(
    (el) => {
      const r = el.getBoundingClientRect()
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }
    },
  )

  return {
    fileTriggerRects,
    numericCount: doc.querySelectorAll('.vc-num input').length,
    sliderThumb: pointOf('.rp-root [role="slider"]'),
    libTab: pointOf('nav.toptabs button:nth-child(3)'),
    undoBtn: pointOf('.vc-undo button'),
  }
})

const midOf = (v: number | [number, number]): number =>
  Array.isArray(v) ? (v[0] + v[1]) / 2 : v

const safeClicks = clicks.filter((action) => {
  if (typeof action !== 'object' || !('Click' in action)) return true
  if (action.Click.fingerprint.textContent?.includes('导入本地书籍')) {
    return false
  }
  const x = midOf(action.Click.point.x)
  const y = midOf(action.Click.point.y)
  return !domTargets.current.fileTriggerRects.some(
    (r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom,
  )
})

const validBookImports = actions(() => {
  const lib = librarySnap.current
  if (!lib.hasFileInput || lib.isImporting || lib.totalBooks >= 8) return []
  return [
    ...VALID_BOOK_BUNDLES.map((b) => injectBookFiles(b, 'input')),
    injectBookFiles([RICH_BOOK_EPUB], 'drop'),
  ]
})

const invalidBookImports = actions(() => {
  const lib = librarySnap.current
  if (!lib.hasFileInput || lib.isImporting) return []
  return EDGE_CASE_BUNDLES.map((b) => injectBookFiles(b, 'input'))
})

const bootstrapBooksFirst = actions(() => {
  const lib = librarySnap.current
  if (lib.hasAnyBookHint || lib.isImporting) return []
  if (lib.hasFileInput) {
    return [injectBookFiles(BOOTSTRAP_BUNDLE, 'input')]
  }
  const libBtn = domTargets.current.libTab
  if (!libBtn) return []
  return [
    {
      Click: {
        fingerprint: {
          testId: null,
          id: null,
          role: 'button',
          accessibleName: '书籍库',
          tag: 'button',
          href: null,
          nameAttr: null,
          placeholder: null,
          inputType: null,
          textContent: '书籍库',
          structuralPath: null,
        },
        point: libBtn,
      },
    },
  ]
})

const numericBoundaryEdits = actions(() => {
  const count = domTargets.current.numericCount
  if (count === 0) return []
  const out: ActionTemplate[] = []
  for (let i = 0; i < count; i++) {
    for (const val of ['', '0', '-20', '420', '99999']) {
      out.push(editNumericField(i, val))
    }
  }
  return out
})

const staleReaderUrlNav = actions(() => {
  if (!librarySnap.current.hasAnyBookHint) return []
  return [openBookmarkedReaderUrl('stale-deleted-book-id')]
})

const undoPendingDeletion = actions(() => {
  const undo = domTargets.current.undoBtn
  if (!undo) return []
  return [
    {
      Click: {
        fingerprint: {
          testId: null,
          id: null,
          role: 'button',
          accessibleName: null,
          tag: 'button',
          href: null,
          nameAttr: null,
          placeholder: null,
          inputType: null,
          textContent: '撤销',
          structuralPath: null,
        },
        point: undo,
      },
    },
  ]
})

const keyboardShortcuts = actions(() => {
  if (stageSnap.current.inLiveStage) {
    return [
      { PressKey: { code: 32 } },
      { PressKey: { code: 37 } },
      { PressKey: { code: 39 } },
      { PressKey: { code: 27 } },
    ]
  }
  if (readerSnap.current.hasDrawer || librarySnap.current.editFormCount > 0) {
    return [{ PressKey: { code: 27 } }, { PressKey: { code: 13 } }]
  }
  return []
})

const sliderDrags = actions(() => {
  const thumb = domTargets.current.sliderThumb
  if (!thumb) return []
  return [-120, -40, 60, 140].map((dx): ActionTemplate => ({
    MouseDrag: {
      from: thumb,
      to: { x: Math.max(24, thumb.x + dx), y: thumb.y },
      steps: 6,
      delayMillis: 15,
    },
  }))
})

const responsiveViewports = actions((): ActionTemplate[] => [
  { SetViewport: { width: 1280, height: 800 } },
  { SetViewport: { width: 900, height: 768 } },
  { SetViewport: { width: 390, height: 844 } },
])

export const appExploration = weighted([
  [45, bootstrapBooksFirst],
  [30, safeClicks],
  [12, undoPendingDeletion],
  [8, validBookImports],
  [4, invalidBookImports],
  [8, inputs],
  [6, numericBoundaryEdits],
  [3, staleReaderUrlNav],
  [8, keyboardShortcuts],
  [8, scroll],
  [5, sliderDrags],
  [3, responsiveViewports],
  [3, back],
  [2, forward],
  [2, reload],
  [3, waitOnce],
])

export const libraryExploration = weighted([
  [40, bootstrapBooksFirst],
  [32, safeClicks],
  [16, undoPendingDeletion],
  [14, validBookImports],
  [8, invalidBookImports],
  [10, inputs],
  [6, keyboardShortcuts],
  [6, scroll],
  [3, responsiveViewports],
  [3, back],
  [2, reload],
  [4, waitOnce],
])

export const readerExploration = weighted([
  [45, bootstrapBooksFirst],
  [32, safeClicks],
  [6, validBookImports],
  [6, inputs],
  [6, numericBoundaryEdits],
  [4, staleReaderUrlNav],
  [14, scroll],
  [8, sliderDrags],
  [6, keyboardShortcuts],
  [4, responsiveViewports],
  [4, back],
  [2, forward],
  [2, reload],
  [4, waitOnce],
])

export const trainerExploration = weighted([
  [45, bootstrapBooksFirst],
  [30, safeClicks],
  [6, validBookImports],
  [10, inputs],
  [10, numericBoundaryEdits],
  [14, keyboardShortcuts],
  [6, sliderDrags],
  [4, scroll],
  [3, responsiveViewports],
  [2, back],
  [2, reload],
  [6, waitOnce],
])
