// Base UI primitives, Apace-skinned
export { Popover } from './components/Popover'
export { Dialog } from './components/Dialog'
export { Menu } from './components/Menu'
export { Select } from './components/Select'
export { Slider } from './components/Slider'
export { Tooltip } from './components/Tooltip'

// App pattern copies (visual parity with Apace)
export { ModeCard, ModeCardGroup } from './components/ModeCard'
export { CheckRow } from './components/CheckRow'
export { StarRating } from './components/StarRating'
export { Field } from './components/Field'
export { Button } from './components/Button'
export { PrototypeSwitcher } from './components/PrototypeSwitcher'

// Data display (extracted from SessionStats / records page)
export { Table, type TableColumn } from './components/Table'
export { Chart, type ChartSeries, type ChartPoint } from './components/Chart'
export { List } from './components/List'

// App components (router decoupled via props)
export { TopBar } from './components/TopBar'
// Body-font registry (TopBar's picker list; the app keeps a synced copy for boot)
export { FONTS } from './lib/fonts'
export type { AppFont } from './lib/fonts'
export { Rail } from './components/Rail'
export { Quiz } from './components/Quiz'
export { SessionStats } from './components/SessionStats'
export type { StatsSession, StatsBook } from './components/SessionStats'
export { UndoToast } from './components/UndoToast'
export { Reader } from './components/Reader'
export type {
  ReaderCfg,
  ReaderTiming,
  ReaderBlock,
  ReaderMarks,
} from './components/Reader'
export { Toc } from './components/Toc'
export {
  RangePicker,
  type Range,
  type RangeChapter,
} from './components/RangePicker'
export { Drawer } from './components/Drawer'
export { ParagraphStage } from './components/ParagraphStage'
export {
  TrainerConfig,
  TrainerStage,
  TrainerResult,
} from './components/Trainer'
export type { ParagraphStep } from './components/ParagraphStage'

// Training-stage engine (imperative hot-path functions; app's Session satisfies StageSession)
export {
  renderStageView,
  updateGuide,
  guideHl,
  guideParas,
  blackoutView,
  blkWorstFit,
  blkLines,
  blkStepMs,
  rsvpView,
  flashView,
  fitBlkPage,
} from './components/Stage'
export type { StageSession, StageCfg, StageStep } from './components/Stage'

// Originals
export { Hint } from './components/Hint'
export { StepRow } from './components/StepRow'
export { useScrollLit } from './components/useScrollLit'
export { useUndoStack } from './components/useUndoStack'
export { useStopwatch, type Stopwatch } from './components/useStopwatch'
