import { always, eventually, now } from '@antithesishq/bombadil'
import {
  noConsoleErrors,
  noHttpErrorCodes,
  noUncaughtExceptions,
  noUnhandledPromiseRejections,
} from '@antithesishq/bombadil/browser/defaults/properties'
import {
  librarySnap,
  quizSnap,
  readerSnap,
  renderHealthSnap,
  routeSnap,
  stageSnap,
  storageSnap,
  themeSnap,
} from './extractors.ts'

export {
  noConsoleErrors,
  noHttpErrorCodes,
  noUncaughtExceptions,
  noUnhandledPromiseRejections,
}

export const resourcesStayBounded = always(
  () =>
    renderHealthSnap.current.jsListeners < 20_000 &&
    renderHealthSnap.current.domNodes < 25_000 &&
    renderHealthSnap.current.jsHeapUsed < 512 * 1024 * 1024,
)

export const validRouteAndOrigin = always(
  () => routeSnap.current.sameOrigin && routeSnap.current.validPath,
)

export const appShellNeverStuckBlank = always(() =>
  eventually(() => routeSnap.current.hasShell).within(1200, 'milliseconds'),
)

export const noBrokenRenderedValues = always(
  () =>
    !renderHealthSnap.current.hasBrokenText &&
    !renderHealthSnap.current.hasInvalidSvg,
)

export const noBrokenImages = always(
  () => renderHealthSnap.current.brokenImages === 0,
)

export const noHorizontalViewportOverflow = always(
  () => renderHealthSnap.current.horizontalOverflowPx <= 2,
)

export const themeAndFontSynced = always(
  () => themeSnap.current.validAttrs && themeSnap.current.syncedWithStorage,
)

export const storedConfigsWithinBounds = always(
  () =>
    storageSnap.current.trainerCfgValid && storageSnap.current.readerCfgValid,
)

export const libraryEditorAndFilterConsistent = always(
  () =>
    librarySnap.current.editFormCount <= 1 &&
    librarySnap.current.activeFilterCount === 1 &&
    librarySnap.current.chipCountMatchesRows,
)

export const undoToastEventuallySettles = always(() => {
  const note = librarySnap.current.undoNote
  return now(() => note !== '').implies(
    eventually(() => librarySnap.current.undoNote !== note).within(
      8,
      'seconds',
    ),
  )
})

export const readerParagraphsAndTimerValid = always(() => {
  const r = readerSnap.current
  if (!r.inBookReader) return r.rangePickerValid
  return (
    r.paraCount > 0 &&
    r.selectedParaCount <= 1 &&
    r.monotonicParas &&
    r.timerValid &&
    r.settleMatchesRunning &&
    r.rangePickerValid
  )
})

export const richBookFiguresResolve = always(() =>
  now(() => readerSnap.current.unresolvedFigures > 0).implies(
    eventually(
      () =>
        readerSnap.current.unresolvedFigures === 0 ||
        !readerSnap.current.inBookReader,
    ).within(3, 'seconds'),
  ),
)

export const trainerStageAndQuizValid = always(() => {
  const s = stageSnap.current
  const q = quizSnap.current
  return (
    s.pauseUiMatches &&
    s.progressValid &&
    s.stageDomValid &&
    q.quizValid &&
    q.resultValid
  )
})

export const liveStageAdvancesWhenRunning = always(() => {
  const sig = stageSnap.current.stageSig
  return now(
    () =>
      stageSnap.current.inLiveStage &&
      !stageSnap.current.paused &&
      storageSnap.current.fastPace,
  ).implies(
    eventually(
      () =>
        !stageSnap.current.inLiveStage ||
        stageSnap.current.paused ||
        !storageSnap.current.fastPace ||
        stageSnap.current.stageSig !== sig,
    ).within(5, 'seconds'),
  )
})
