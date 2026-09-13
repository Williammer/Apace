// Local comprehension-quiz generation — word/phrase recall (cloze): take a sentence from the text, blank one content word, distractors sampled from the same book.
// The answer key is always the original text, so scoring is objective without AI; the production version may swap in AI-generated questions.

export interface QuizQ {
  q: string
  opts: string[]
  ok: number
  why: string
}

export const CJK_STOP =
  /[的了是在和与就也都而且被把个什么这那么因为所以如果但还又再便却只是不没很像更为]/
// The CJK range also contains full-width punctuation (。，、 etc.); runs containing punctuation don't qualify as words
export const CJK_PUNCT = /[。、，！？；：·…—―“”‘’（）《》〈〉【】〔〕]/
export const LAT_STOP = new Set([
  'that',
  'with',
  'this',
  'from',
  'have',
  'they',
  'been',
  'were',
  'which',
  'their',
  'would',
  'there',
  'what',
  'when',
  'your',
  'them',
  'other',
  'than',
  'then',
  'look',
  'only',
  'come',
  'over',
  'also',
  'back',
  'after',
  'just',
  'know',
  'take',
  'into',
  'some',
  'could',
  'these',
  'those',
  'where',
  'while',
  'about',
  'again',
  'every',
  'said',
  'went',
  'upon',
])

const shuffle = <T>(a: T[]): T[] => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const blank = (n: number) => '＿'.repeat(Math.max(2, n))

// Approximation of a Chinese "word": a 2–4 char run cut by punctuation/whitespace (no function-word chars, no punctuation)
function cjkRuns(s: string): string[] {
  return (s.match(/[⺀-鿿豈-﫿぀-ヿ가-힯]{2,4}/g) || []).filter(
    (w) => !CJK_STOP.test(w) && !CJK_PUNCT.test(w),
  )
}

function makeCjk(sent: string, pool: string[]): QuizQ | null {
  const cand = shuffle(cjkRuns(sent))
  for (const ans of cand) {
    if (!sent.includes(ans)) continue
    const near = pool.filter(
      (w) =>
        w !== ans &&
        !w.includes(ans) &&
        !ans.includes(w) &&
        Math.abs(w.length - ans.length) <= 1 &&
        !sent.includes(w),
    )
    const ds = shuffle([...new Set(near)]).slice(0, 3)
    if (ds.length < 3) continue
    const opts = shuffle([ans, ...ds])
    return {
      q: sent.replace(ans, blank(ans.length)),
      opts,
      ok: opts.indexOf(ans),
      why: `原句：「${sent}」`,
    }
  }
  return null
}

function makeLat(sent: string, pool: string[]): QuizQ | null {
  const words = [
    ...new Set(
      (sent.match(/[A-Za-z][A-Za-z'-]{3,}/g) || []).map((w) => w.toLowerCase()),
    ),
  ].filter((w) => !LAT_STOP.has(w))
  for (const ans of shuffle(words)) {
    if (!sent.toLowerCase().includes(ans)) continue
    const near = pool.filter(
      (w) =>
        w !== ans &&
        Math.abs(w.length - ans.length) <= 2 &&
        !sent.toLowerCase().includes(w),
    )
    const ds = shuffle([...new Set(near)]).slice(0, 3)
    if (ds.length < 3) continue
    const opts = shuffle([ans, ...ds])
    return {
      q: sent.replace(new RegExp(ans, 'i'), blank(Math.ceil(ans.length / 2))),
      opts,
      ok: opts.indexOf(ans),
      why: `Original: “${sent}”`,
    }
  }
  return null
}

export function generateQuiz(text: string, cjk: boolean, n = 3): QuizQ[] {
  const sents = shuffle(
    (text.match(/[^。！？!?\n]+[。！？!?]?/g) || [])
      .map((s) => s.trim())
      .filter((s) => s.length >= 12),
  ).slice(0, n * 6)
  const pool = cjk
    ? cjkRuns(text)
    : [
        ...new Set(
          (text.match(/[A-Za-z][A-Za-z'-]{3,}/g) || []).map((w) =>
            w.toLowerCase(),
          ),
        ),
      ].filter((w) => !LAT_STOP.has(w))
  const out: QuizQ[] = []
  const used = new Set<string>()
  for (const s of sents) {
    if (out.length >= n) break
    if (used.has(s)) continue
    const q = cjk ? makeCjk(s, pool) : makeLat(s, pool)
    if (q) {
      used.add(s)
      out.push(q)
    }
  }
  return out
}
