import { useState } from 'react'
import { Button as BaseButton } from '@base-ui/react/button'
import { Button } from './Button'
import { generateQuiz, type QuizQ } from '../lib/quiz'

// Post-reading comprehension quiz (v2-01 three-stage design: answer each question -> original-sentence reveal -> dot score)
// Questions are generated locally from the source text by lib/quiz (word/phrase recall), no network involved
export function Quiz({
  text,
  cjk,
  onScore,
}: {
  text: string
  cjk: boolean
  onScore?: (pct: number) => void
}) {
  const [qs, setQs] = useState<QuizQ[]>(() => generateQuiz(text, cjk, 3))
  const [qi, setQi] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)

  if (!qs.length)
    return (
      <div className="sub" style={{ padding: '10px 0' }}>
        本篇内容太短，出不了回忆题。
      </div>
    )

  if (done) {
    const pct = Math.round((score / qs.length) * 100)
    return (
      <div className="qz-score" role="status">
        <div className="qz-dots" aria-hidden="true">
          {qs.map((_, i) => (
            <i key={i} className={i < score ? '' : 'miss'} />
          ))}
        </div>
        <b className="mono">{pct}%</b>
        <span>
          理解率 · {score}/{qs.length} 题
        </span>
        <p className="qz-note">
          词句回忆题由本地从原文生成 · 正式版可由 AI 出题
        </p>
        <div className="qz-acts">
          <Button
            variant="quiet"
            onClick={() => {
              setQs(generateQuiz(text, cjk, 3))
              setQi(0)
              setPick(null)
              setScore(0)
              setDone(false)
            }}
          >
            再测一次
          </Button>
        </div>
      </div>
    )
  }

  const q = qs[qi]
  const answered = pick != null
  const right = answered && pick === q.ok

  function choose(i: number) {
    if (answered) return
    setPick(i)
    if (i === q.ok) setScore((s) => s + 1)
  }
  function next() {
    if (qi + 1 < qs.length) {
      setQi(qi + 1)
      setPick(null)
    } else {
      const finalScore = score
      setDone(true)
      onScore?.(Math.round((finalScore / qs.length) * 100))
    }
  }

  return (
    <div className="qz">
      <p className="qz-i mono">
        {qi + 1}/{qs.length} · 词句回忆
      </p>
      <h3 className="qz-t">{q.q}</h3>
      <div className="qz-opts" role="group" aria-label="选项">
        {q.opts.map((t, i) => (
          <BaseButton
            key={t}
            className={
              answered ? (i === q.ok ? 'ok' : i === pick ? 'no' : 'dim') : ''
            }
            onClick={() => choose(i)}
          >
            {t}
          </BaseButton>
        ))}
      </div>
      {answered && (
        <>
          <p className="qz-why" aria-live="polite">
            <b>{right ? '答对了。' : '再读一次。'}</b>
            {q.why}
          </p>
          <div className="qz-acts">
            <Button variant="primary-sm" onClick={next}>
              {qi + 1 < qs.length ? '下一题' : '看理解率'}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
