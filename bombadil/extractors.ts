import { extract } from '@antithesishq/bombadil/browser'

export const routeSnap = extract((state) => {
  const doc = state.document
  const win = state.window
  const pathname = win.location.pathname
  const validPaths = ['/', '/library', '/read', '/train', '/manage']
  const rootChildren = doc.getElementById('root')?.childElementCount ?? 0
  const hasChrome =
    doc.querySelector('header.vc-top, .vc-train, .vc-root .vc-card') !== null
  const currentUrl = state.navigationHistory.current.url
  return {
    sameOrigin: currentUrl.startsWith(win.location.origin),
    pathname,
    validPath: validPaths.includes(pathname),
    hasShell: rootChildren > 0 && hasChrome,
  }
})

export const renderHealthSnap = extract((state) => {
  const doc = state.document
  const win = state.window
  const badRe =
    /(?:^|[^\w-])(NaN|Infinity|-Infinity)(?:$|[^\w-])|\[object Object\]/
  const bodyBad = badRe.test(doc.body?.innerText ?? '')
  const inputBad = Array.from(doc.querySelectorAll('input, textarea')).some(
    (el) => {
      const val = (el as HTMLInputElement).value ?? ''
      return badRe.test(val) || val === 'undefined'
    },
  )
  const svgAttrs = ['d', 'cx', 'cy', 'x', 'y', 'width', 'height', 'viewBox']
  const svgBad = Array.from(
    doc.querySelectorAll('svg, path, circle, rect, line, polyline, text'),
  ).some((el) =>
    svgAttrs.some((a) => {
      const v = el.getAttribute(a) ?? ''
      return v.includes('NaN') || v.includes('Infinity')
    }),
  )
  const brokenImages = Array.from(doc.querySelectorAll('img')).filter(
    (img) =>
      img.complete &&
      Boolean(img.getAttribute('src')) &&
      img.naturalWidth === 0,
  ).length
  const docEl = doc.documentElement
  const horizontalOverflowPx = docEl
    ? Math.max(0, Math.round(docEl.scrollWidth - win.innerWidth))
    : 0
  return {
    hasBrokenText: bodyBad || inputBad,
    hasInvalidSvg: svgBad,
    brokenImages,
    horizontalOverflowPx,
    domNodes: state.resources.dom_nodes,
    jsListeners: state.resources.js_event_listeners,
    jsHeapUsed: state.resources.js_heap_used,
  }
})

export const themeSnap = extract((state) => {
  const docEl = state.document.documentElement
  const ls = state.window.localStorage
  const fams = ['plain', 'obs', 'lab', 'room', 'lamp', 'warm']
  const fonts = ['kai', 'song', 'fang', 'hei', 'inter']
  const domThm = docEl.dataset.thm ?? ''
  const domMode = docEl.dataset.mode ?? ''
  const domFont = docEl.dataset.font ?? ''
  const validAttrs =
    fams.includes(domThm) &&
    (domMode === 'light' || domMode === 'dark') &&
    fonts.includes(domFont) &&
    docEl.style.colorScheme === domMode

  let syncedWithStorage = true
  try {
    const parsed = JSON.parse(ls.getItem('sr:theme') || '{}') as {
      fam?: string
      mode?: string
    }
    const famOk =
      !parsed.fam || !fams.includes(parsed.fam) || domThm === parsed.fam
    const modeExplicit = parsed.mode === 'light' || parsed.mode === 'dark'
    const modeOk = !modeExplicit || domMode === parsed.mode
    const rawFont = ls.getItem('sr:font') ?? ''
    const fontOk = !fonts.includes(rawFont) || domFont === rawFont
    syncedWithStorage = famOk && modeOk && fontOk
  } catch {
    syncedWithStorage = false
  }
  return { validAttrs, syncedWithStorage }
})

export const storageSnap = extract((state) => {
  const ls = state.window.localStorage
  const checkBounds = (
    obj: Record<string, unknown>,
    rules: [string, number, number][],
  ) =>
    rules.every(([k, lo, hi]) => {
      const v = obj[k]
      return (
        v === undefined ||
        (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi)
      )
    })

  let trainerCfgValid = true
  let fastPace = true
  try {
    const c = JSON.parse(ls.getItem('sr:cfg') || '{}') as Record<
      string,
      unknown
    >
    const modes = ['rsvp', 'flash', 'blackout']
    const modeVal = typeof c.mode === 'string' ? c.mode : undefined
    const modeOk =
      c.mode === undefined || (modeVal !== undefined && modes.includes(modeVal))
    trainerCfgValid =
      modeOk &&
      checkBounds(c, [
        ['wpm', 50, 9000],
        ['chunk', 1, 16],
        ['perLine', 4, 100],
        ['lines', 1, 15],
        ['secPerLine', 0.1, 30],
        ['secPerLineBlk', 0.1, 10],
        ['font', 12, 216],
        ['fontBlk', 10, 58],
        ['lift', -600, 600],
      ])
    const m = modeVal ?? 'rsvp'
    const wpm = Number(c.wpm ?? 350)
    const spl = Number(c.secPerLine ?? 1)
    const splBlk = Number(c.secPerLineBlk ?? 1)
    fastPace =
      m === 'rsvp' ? wpm >= 120 : m === 'flash' ? spl <= 2 : splBlk <= 0.8
  } catch {
    trainerCfgValid = false
  }

  let readerCfgValid = true
  try {
    const r = JSON.parse(ls.getItem('sr:readcfg') || '{}') as Record<
      string,
      unknown
    >
    readerCfgValid = checkBounds(r, [
      ['lh', 1.6, 2.8],
      ['fs', 14, 24],
      ['w', 560, 960],
    ])
  } catch {
    readerCfgValid = false
  }
  return { trainerCfgValid, readerCfgValid, fastPace }
})

export const librarySnap = extract((state) => {
  const doc = state.document
  const onLibrary = state.window.location.pathname === '/library'
  const hasFileInput = doc.querySelector('input[type="file"]') !== null
  const bookRows = doc.querySelectorAll('.book').length
  const editFormCount = doc.querySelectorAll('.book.edit').length
  const undoNote = doc.querySelector('.vc-undo span')?.textContent?.trim() ?? ''
  const filterBtns = Array.from(doc.querySelectorAll('.labrow button'))
  const activeBtns = filterBtns.filter(
    (b) => b.getAttribute('aria-pressed') === 'true',
  )
  const activeFilterCount =
    onLibrary && filterBtns.length > 0 ? activeBtns.length : 1
  const labelDigits = (activeBtns[0]?.textContent ?? '').match(/(\d+)\s*$/)
  const chipCountMatchesRows =
    !onLibrary ||
    editFormCount > 0 ||
    !labelDigits ||
    Number(labelDigits[1]) === bookRows
  const allDigits = (filterBtns[0]?.textContent ?? '').match(/(\d+)\s*$/)
  const totalBooks = allDigits ? Number(allDigits[1]) : bookRows
  const hasAnyBookHint =
    totalBooks > 0 ||
    Boolean(state.window.localStorage.getItem('sr:last')) ||
    doc.querySelectorAll('.mats button, .rplist').length > 0

  const isImporting = doc.querySelector('.vc-load') !== null

  return {
    hasFileInput,
    isImporting,
    totalBooks,
    hasAnyBookHint,
    editFormCount,
    undoNote,
    activeFilterCount,
    chipCountMatchesRows,
  }
})

export const readerSnap = extract((state) => {
  const doc = state.document
  const onRead = state.window.location.pathname === '/read'
  const rplist = doc.querySelector('article.rplist')
  const inBookReader = onRead && rplist !== null
  const paras = rplist
    ? Array.from(rplist.querySelectorAll('p.rp[data-para]'))
    : []
  const indices = paras.map((p) => Number(p.getAttribute('data-para')))
  const monotonicParas = indices.every(
    (v, i) => Number.isInteger(v) && (i === 0 || v > indices[i - 1]!),
  )
  const selectedParaCount = paras.filter((p) =>
    p.classList.contains('sel'),
  ).length
  const tmrText = doc.querySelector('.tmr')?.textContent?.trim()
  const timerValid = tmrText === undefined || /^\d+:\d{2}$/.test(tmrText)
  const hasSettle = doc.querySelector('.tgl.settle') !== null
  const timerRunning =
    doc.querySelector('.tmr + .tgl')?.getAttribute('aria-pressed') === 'true'
  const unresolvedFigures = inBookReader
    ? doc.querySelectorAll('figure.rpfig > figcaption.rpfig-cap').length
    : 0
  const rpRoot = doc.querySelector('.rp-root')
  const noToc = Array.from(rpRoot?.querySelectorAll('.rp-note') ?? []).some(
    (el) => (el.textContent ?? '').includes('没有目录'),
  )
  const chapBtn = rpRoot?.querySelector(
    '.rp-mode button',
  ) as HTMLButtonElement | null
  const rangePickerValid = !rpRoot || !noToc || Boolean(chapBtn?.disabled)

  return {
    inBookReader,
    paraCount: paras.length,
    selectedParaCount,
    monotonicParas,
    timerValid,
    settleMatchesRunning: !hasSettle || timerRunning,
    unresolvedFigures,
    hasDrawer: doc.querySelector('[role="dialog"]') !== null,
    rangePickerValid,
  }
})

export const stageSnap = extract((state) => {
  const doc = state.document
  const root = doc.querySelector('.vc-train')
  const inLiveStage =
    state.window.location.pathname === '/train' && root !== null
  if (!inLiveStage || !root) {
    return {
      inLiveStage: false,
      paused: false,
      pauseUiMatches: true,
      progressValid: true,
      stageDomValid: true,
      stageSig: '',
    }
  }
  const paused = root.querySelector('.pzmark') !== null
  const pauseUiMatches = paused === (root.querySelector('.cfgbtn') !== null)
  const nowVal = Number(
    root
      .querySelector('.vprog i[role="progressbar"]')
      ?.getAttribute('aria-valuenow') ?? '0',
  )
  const progressValid = Number.isFinite(nowVal) && nowVal >= 0 && nowVal <= 100
  const stg = root.querySelector('.stg')
  const rsvpOk =
    !stg?.querySelector(':scope > .w') ||
    stg.querySelectorAll(':scope > .w .pv').length === 1
  const flashLns = stg?.querySelectorAll(':scope > .stg-flash .ln').length ?? 0
  const flashOk =
    !stg?.querySelector(':scope > .stg-flash') ||
    (flashLns >= 1 && flashLns <= 15)
  const blkGroups = Array.from(
    stg?.querySelectorAll(':scope > .stg-blkpage .blkg') ?? [],
  )
  const curCount = blkGroups.filter((g) => g.classList.contains('cur')).length
  const blkOk =
    blkGroups.length === 0 || (blkGroups.length <= 10 && curCount === 1)
  const charsText = root.querySelector('.vtop .mono')?.textContent?.trim() ?? ''
  const stgText = (stg?.textContent ?? '').slice(0, 48)

  return {
    inLiveStage: true,
    paused,
    pauseUiMatches,
    progressValid,
    stageDomValid: rsvpOk && flashOk && blkOk,
    stageSig: `${charsText}|${stgText}`,
  }
})

export const quizSnap = extract((state) => {
  const doc = state.document
  const qz = doc.querySelector('.qz')
  let quizValid = true
  if (qz) {
    const prompt = qz.querySelector('.qz-t')?.textContent ?? ''
    const opts = Array.from(qz.querySelectorAll('.qz-opts button')).map(
      (b) => b.textContent?.trim() ?? '',
    )
    const answered = qz.querySelector('.qz-why') !== null
    const okBtns = qz.querySelectorAll('.qz-opts button.ok').length
    quizValid =
      prompt.includes('＿＿') &&
      opts.length === 4 &&
      new Set(opts.filter(Boolean)).size === 4 &&
      (!answered || okBtns === 1)
  }
  const resBig = doc.querySelector('.vc-res .big')?.textContent?.trim() ?? ''
  const resCap = doc.querySelector('.vc-res .cap')?.textContent?.trim() ?? ''
  const skippedOnly = resBig === '—' && resCap === '未记录'
  const numMatch = resBig.match(/^(\d+)$/)
  const resultValid =
    !resBig || skippedOnly || (numMatch !== null && Number(numMatch[1]) > 0)
  return { quizValid, resultValid }
})
