# How do reading apps and trainers scope a session's material, and what happens at the end of that scope?

Date: 2026-09-20
Question (from user): prior art for a "pick a range → train → quiz on that range → show metrics"
flow — how reading apps and speed-reading tools let a user pick the MATERIAL SCOPE for
one session, and what happens when that scope ends. Facts and prior art only; the
synthesis happens on the main thread.

## TL;DR

- **No mainstream reading app offers "read from X to Y" range selection.** Verified
  absence across official docs for Kindle, Apple Books, Kobo, and Google Play Books:
  every documented mechanism is a single-point jump (Go To page/location, TOC,
  chapter-skip icons, skim). Reading apps scope a session implicitly (open → read →
  close) or by time (daily-minutes goals), never by an explicit text range.
- **The wild has three session-scope idioms:** (1) *estimates* — "time left in
  chapter/book" computed from measured reading speed (Kindle, KOReader, readest);
  (2) *daily time budgets* — Apple Books Reading Goals (default 5 min/day),
  Kindle FreeTime daily reading goal; (3) *pre-chunked issues* — Serial Reader
  auto-splits any EPUB (unabridged) into ~20-minute daily issues and the free tier
  enforces one-issue-a-day; "Read Ahead" is the paid tier. That is the flagship
  "just accept the next chunk" precedent.
- **Speed-reading trainers don't publish word-count session curricula.** The unit
  is either the user's own text run through an RSVP/guide engine (Spreeder,
  Outread, Syllable, readest's RSVP mode) or fixed timed drills (Acceleread:
  "15 minutes a day"). Only two products pair speed work with comprehension
  checks: 7 Speed Reading (speed test brackets every module; comprehension tests
  on-demand, on stored texts) and Acceleread ("every drill is paired with
  comprehension checks"). Pure RSVP readers (Spritz, Outread, Syllable) end a
  chunk with nothing.
- **RSVP research fixes rates, not session sizes.** Canonical RSVP is one word
  every ~100 ms (~600 wpm); comprehension holds only when total presentation time
  equals normal reading time and degrades when sped up (Juola 1982: ~50% drop;
  Rayner et al. 2016: doubling/tripling speeds "unlikely" with intact
  comprehension). Sentence-boundary pauses demonstrably protect comprehension
  (Masson 1983). **No paper or vendor doc recommends a practice-session length or
  words-per-session.** The lab paradigm "read a passage → take an MC quiz" is
  exactly Rubin & Turano's 1992 method.
- **Chunk-scoped quizzing has one consistent architecture** (ReadTheory,
  Achieve3000, AR, CommonLit, Newsela): the quiz covers exactly the text just
  read, never different text; adaptivity adjusts the *next* chunk's difficulty,
  not the current quiz; feedback splits into two layers — in-chunk low-stakes
  answer-until-correct gates (CommonLit Guided Reading Mode, Newsela Checks for
  Understanding) and an end-of-chunk scored one-try quiz with post-hoc review of
  wrong answers (AR shows wrong answers red-X'd, correct green-checked).
  ReadTheory is the outlier making even the scored layer per-answer live.
- **Page-based ranges are structurally unstable in reflowable text.** EPUB 3.3
  says pagination is a reading-system rendering decision ("dynamic pagination"),
  and The StoryGraph's own roadmap documents buddy-read comments going "out of
  sync" because percentages don't align across formats. Stable anchors exist and
  are well-specified: Kindle Locations (official: return to the same place
  "regardless of the text size"), EPUB CFI (explicitly supports ranges:
  `epubcfi(P,S,E)`), Readium Locators, epub.js char/word-spaced CFI locations.

> 中文一句话：**没有任何主流阅读 App 提供"从 X 读到 Y"的范围选择**——业界只有三种
> 会话范围惯例：基于实测速度的"剩余时间"估算、按分钟的每日目标、以及 Serial Reader
> 式的"整书自动切 ~20 分钟一期、默认只准读下一期"。训练类产品几乎都不做块后测验
> （只有 7 Speed Reading 和 Acceleread 例外）；教育类产品的统一架构是"测验范围 =
> 刚读的那段文本，自适应只调下一段难度"；reflowable 文本的"页"随字体/排版漂移，
> 稳定锚点是 Kindle Locations / EPUB CFI / Apace 已有的 unit offset。

## Q1. Reading apps: session goals, time estimates, range selection

### Kindle

- **Time to Read / Time left in chapter / Time left in book** — official Kindle
  Paperwhite User Guide (PDF downloaded from Amazon's CDN and text-extracted;
  identical wording in both editions):
  "Your Kindle includes Time to Read, a feature that helps you know how long it
  will take to finish a chapter or book and displays that information on the
  Reading Navigation toolbar located at the bottom of the screen."
  Computation, stated first-party: "The Time to Read feature uses a unique
  algorithm to estimate the amount of time it will take you to complete the
  chapter or book **based on your past and current reading speed. Your specific
  reading speed is stored only on your Kindle; it is not stored on Amazon
  servers.**" The Kindle app's Play Store listing (developer Amazon Mobile LLC)
  repeats it: "how much time you have left in the chapter or book **based on your
  actual reading speed**."
  (PDFs: d1ergij2b6wmg5.cloudfront.net/EP/Kindle_User_Guide_EN-US.pdf and
  …/EC/…; listing: play.google.com/store/apps/details?id=com.amazon.kindle)
- **Surfacing / user control** — user guide: "When reading, select Reading
  Progress from the menu, then choose the tracking option you want to display.
  Options may include: Location in book / Page in book / Time left in chapter /
  Time left in book / None." One of five bottom-bar modes, mutually exclusive.
  Kindle for Web help (amazon.com/gp/help/customer/display.html?nodeId=TT200NNkr2BE4Jnsy9):
  "Reading Progress: Select to show time left in chapter, page in book, and/or
  time left in book."
- **Locations vs pages** — user guide: "Because Kindle books can be read on
  devices with different screen sizes, locations identify specific places in a
  book, just like a page number would for a print book… Many Kindle books also
  contain page numbers that correspond to the real page numbers in an actual
  print book. (Not all Kindle books include page numbers.)" The live legacy help
  page (amazon.com/gp/help/customer/display.html?nodeId=200375680) states the
  font-size property verbatim: "**Changing the text size on Kindle also changes
  the page numbering, but with locations, you return to the same place every
  time regardless of the text size.**"
- **Reading goals** — the only officially documented Kindle goal is kids
  profiles: "Use the Daily Reading Goal option to specify the number of minutes
  your child should read each day" (FreeTime chapter of the user guide). The
  Kindle *app's* daily goal/streaks/Reading Insights has **no Amazon help page**
  (community threads only — unverifiable).

### Apple Books

- Reading Goals are **minutes-per-day**, surfaced as notifications, with yearly
  book-count alongside (support.apple.com/guide/iphone/set-reading-goals-iph6013e96f4/ios):
  "The Books app helps you keep track of how many minutes you read each day, and
  how many books and audiobooks you finish each year." Default: "If you don't
  customize your daily reading goal, it's set to **5 minutes per day**." Custom
  goal: "Slide the counter up or down to set the minutes per day that you want
  to read, then tap Adjust Goal." Yearly default: three books/year.
- **End-of-goal behavior is a notification, nothing at a text boundary**:
  "Books sends you notifications when you achieve a reading goal or set a
  reading streak" (plus separate "Coaching" nudges); streaks: "Books lets you
  know how many days in a row you reach your daily reading goal and notifies you
  when you set a record." Mac guide mirrors this
  (support.apple.com/guide/books/set-reading-goals-ibks7c41beea/mac).
- No reading-time-estimate feature is documented anywhere in the Books guides;
  navigation is single-point ("Go to a specific page or location… Enter a word,
  phrase, or page number", support.apple.com/guide/iphone/read-books-iphc1af7c57/ios).

### Kobo

- Officially, help.kobo.com documents only a "Reading stats icon: See your book
  reading progress" plus chapter back/forward icons and a skim circle
  (help.kobo.com/hc/en-us/articles/360020494854). **"Time left" wording is
  officially documented only for audiobooks**: "The remaining minutes left in
  the current chapter. The remaining minutes left in the entire audiobook"
  (help.kobo.com/hc/en-us/articles/4406292712471). The eReader's
  header/footer/pages-left/time-left options are not documented in the help
  center (only a search snippet of the gl.kobobooks.com features page — not
  verified).

### Google Play Books

- No reading-time estimate in any official help article or the Play listing
  (read end-to-end). Closest features: "jump to chapters" navigation and word-level
  kids "Reading practice" (blog.google, Jun 2023). Absence of a time-left
  feature is corroborated only by a Google-community feature request (secondary).

### KOReader (open source — code read)

- Footer items include `pages_left` ("Pages left in chapter"), `pages_left_book`,
  `percentage`, `book_time_to_read` ("Time left to finish book"),
  `chapter_time_to_read` — `frontend/apps/reader/modules/readerfooter.lua`.
  The footer does no math itself; both time items delegate to the statistics
  plugin: `footer.ui.statistics:getTimeForPages(left)`.
- **Time-estimate computation** (`plugins/statistics.koplugin/main.lua`): a
  whole-book mean seconds-per-page, recomputed live:
  `self.avg_time = (self.book_read_time + self.mem_read_time) / (self.book_read_pages + self.mem_read_pages)`.
  Per-page dwell is clamped (SQL `min(sum(duration), 120)` per page —
  `DEFAULT_MAX_READ_SEC = 120`, `DEFAULT_MIN_READ_SEC = 5`; gaps longer than the
  cap count as exactly the cap — an idle clamp). No history → seeded at
  `0.5 * max_sec`. Display: `pages * self.avg_time`. The book-status screen also
  projects a **finish date** from the same mean.
- **Session concept**: a session is one continuous open of the document
  (`start_current_period = os.time()` at init); the stats screens show "Time
  spent reading this session" / "Pages read this session" (SQL over
  `page_stat` since the period start) and today-vs-book aggregates. **There is
  no session-end event or behavior** — the boundary is implicit.
- **End of book** (`readerstatus.lua`): pop-up "You've reached the end of the
  document. What would you like to do?" with configurable action (mark finished /
  book status / next file / beginning / file browser / delete); completed books
  freeze their time-left estimates.
- **Read timer** (`plugins/readtimer.koplugin/main.lua`): wall-clock alarm or
  interval countdown shown in the footer — completely independent of progress.
- **Range selection: verified absent** — `readergoto.lua` accepts an absolute
  page, `+N`/`-N`, a percentage, and one pinned page per book; bookmarks and the
  readerlink location stack are point markers. Nothing defines a bounded range.

### readest (open source — code read)

- Reader footer (`apps/readest-app/src/app/reader/components/ProgressBar.tsx`)
  shows, per settings: `N / total`, percent, **print-edition page numbers from
  the EPUB page-list**, "N pages left in chapter/book", and "N min left in
  chapter/book".
- **Time estimate** differs from KOReader: **median of the last 50 page-dwell
  events** (`statisticsDb.ts` — "Use the median since reading times are skewed";
  needs ≥5 events, else falls back to a coarse locations-based constant).
  `minutes_left = pagesLeft * medianPageDurationSecs / 60`, min 1.
- **RSVP speed-reading mode** (`services/rsvp/RSVPController.ts` +
  `app/reader/components/rsvp/`): WPM 100–1000 (default 300, step 50), ORP focus
  letter, punctuation pause 25–200 ms, CJK char/word modes, skip ±10 words,
  word-length/complexity pause multipliers. **Session scope = one spine section
  at a time** ("Only the primary spine section (one section at a time)"); when
  words run out it requests the next section. Start options
  (`RSVPStartDialog.tsx`): **From Chapter Start / Resume / From Current Page /
  From Selection**. Exit saves position per book in localStorage.
- Statistics are deliberately KOReader-schema-compatible (per-page read events;
  aggregates derived by SQL, never stored; duration clamped
  `[min 3 s, max 120 s]`, 120 s idle timeout; unmount = explicit session-end
  flush).

### Readwise Reader (official docs)

- Progress model is two-tracked
  (docs.readwise.io/reader/docs/faqs/navigation): "Reader tracks two separate
  positions in every document: your **reading progress** (the furthest point
  you've actually read) and your **last location** (wherever you last were…)."
  Skimming is detected by pace ("If you scroll through a document quickly, only
  your last location moves"), and progress is monotonic ("Reading progress also
  never moves backward"). The progress bar encodes read/skimmed/last-location
  states in color; a "Return to X%" button offers to jump back.
- No time-remaining estimate, no RSVP mode, no end-of-document summary is
  documented (closed source — doc-absence ≠ product-absence). Completion is
  "Archive" (non-destructive, keeps highlights searchable,
  docs.readwise.io/reader/docs/faqs/filtered-views).

### Range selection across all apps

**Verified absence.** Kindle (Go To Contents/Page/Location; Page Flip is
skim-and-return), Apple Books (search by page number; TOC scrub), Kobo (chapter
icons, skim circle), Play Books (Contents jump), KOReader (Go To page/%/+N/pin),
readest (slider/TOC/history), Reader (scroll). No official documentation of any
of them describes selecting a from–to range as a reading/training scope.

## Q2. Speed-reading trainers: session units and end-of-chunk behavior

| Product | Session unit | End-of-chunk behavior |
|---|---|---|
| Spreeder (spreeder.com) | User's own content: 52 file formats, cloud library, AI summaries; "4 modes and 14 tunable settings" | Stats/goals/rewards only; **no quiz** on the current site. Play listing describes structured courses, daily exercises, goals "based on time, pages, or words per minute", and "comprehension" as highlighting/notes/summarization (play.google.com/store/apps/details?id=com.ereflect.spreeder) |
| 7 Speed Reading (7speedreading.com — official manual, best-documented trainer) | Fixed exercise modules in 10 levels; each exercise must be completed before the next; texts from a built-in library or user-added | **Speed test at the start of each exercise series and the end of each level** sets the next series' speed ("if you read the text passage at 300 words per minute, the system will display the exercises at 300wpm"). **Comprehension tests are on-demand**, on "specific stored text selections designed to test your memory and comprehension" — not the user's material; results feed Comprehension and "Effective Reading Speed" charts (7speedreading.com/help/help_files/test-yourself.html, …/triple-your-reading-speed.html, …/about-the-courses.html) |
| Acceleread (accelereadapp.com) | "15 Minutes a Day" personalized daily sessions mixing RSVP, Schulte tables, eye exercises; practice on own texts and curated passages | **Comprehension checks are built in**: "every drill pairs speed with checks, because faster reading you don't understand is worthless"; "A quick reading-speed assessment measures your words-per-minute and comprehension" |
| Spritz (spritz.com) | A reader, not a trainer — one word at a time in the "redicle" | Nothing documented (pause/resume). FAQ-only claims: 200 wpm average vs Spritz "300 wpm or more at a comprehension level of 90%", "Read 1000+ Words Per Minute"; session length: "with Spritz you simply hit pause" |
| Outread (outreadapp.com) | User's own content (ePub/PDF/DOC/RTF/TXT, Pocket/Instapaper); Flash (RSVP) or Guide (highlight) modes; 4 peripheral-vision/chunking exercises; "speed (wpm), chunk length" configurable | No quiz, no stats screen documented |
| Syllable (syllableapp.com) | User content/URLs/paste; RSVP; chunk length 1–5 words as you progress | No quiz, no stats screen documented |
| Iris Reading (irisreading.com) | Self-paced video courses with guided drills ($99 foundation tier) | Comprehension taught as technique + FAQ topic; **no per-chunk assessment** documented |
| Readl / Rev / ReadQuick | **Unverifiable**: readl.tv dead (DNS), no listing; "Rev" resolves only to Rev It Up Reading (a course, secondary press only); readquickapp.com dead, 2013–14 press only | — |

**Chunk sizes / rates from research (peer-reviewed):**

- Rayner, Schotter, Masson, Potter & Treiman 2016, "So Much to Read, So Little
  Time" (Psych Sci Public Interest 17(1), journals.sagepub.com/doi/10.1177/1529100615623267 —
  full text read): RSVP studies present "each word in view for about 100 ms
  (i.e., at a speed of about 600 wpm)"; comprehension equals normal reading only
  "when total presentation time was equal to that of normal reading. When the
  RSVP stream was sped up… comprehension and memory suffered" (Juola et al.
  1982: "performance dropped by about 50%"; Potter et al. 1980: recall "dropped
  markedly"). Sentence-boundary pauses matter: "Masson (1983) showed that without
  these pauses, comprehension success was reduced." Verdict: "It is unlikely
  that readers will be able to double or triple their reading speeds… while
  still being able to understand the text as well." Regressions (10–15% of
  skilled readers' eye movements) are functional; RSVP removes them. **The paper
  gives no practice-session-length or words-per-session guidance.**
- Rubin & Turano 1992 (Vision Research 32(5)): RSVP 1171 wpm vs page 303 wpm oral
  reading; Experiment 2 is the exact trainer paradigm — "a multiple-choice
  comprehension test was administered after each passage"; 6 subjects read at
  the max testable 1652 wpm with ≥75% correct; minimum word exposure 69.4 ms.
- Benedetto et al. 2015 (Computers in Human Behavior 45 — direct test of
  Spritz, N=60): "literal comprehension was lower for Spritz than for
  traditional reading"; synthesizing Proaps & Bliss 2014: "four words per second
  (i.e. 250 wpm) may elicit performance comparable to traditional text
  presentation… with sentences and passages getting longer, the processing
  system quickly gets overloaded." Also documents Spritz's pacing: longer words
  displayed longer, longer end-of-sentence pauses.
- Forster 1970: RSVP's limit "is likely to reflect the rate at which structural
  representations of the input can be developed" — a syntax bottleneck.
- Baselines: skilled readers ~200–400 wpm, fixations ~200–250 ms (Rayner 1998,
  doi.org/10.1037/0033-2909.124.3.372).
- **WPM step tables**: nobody publishes one. readest uses 100–1000 step 50
  (default 300); Spritz advertises a 1000+ ceiling; 7SR sets exercise speed to
  your measured rate. The "15 min/day" figure is Acceleread marketing, not
  research.

## Q3. End-of-chunk comprehension quizzing (scope tied to the chunk)

- **ReadTheory** (readtheory.org, help.readtheory.org): unit = one adaptive
  passage + its quiz; adaptivity changes the *difficulty of subsequent
  passages*. Feedback is per-answer and live: "Students get live feedback after
  every answer, so no learning moment is lost." Gamified mastery: "+1 KP per
  correct answer, +3 KP for a correct challenge question, +15 KP for passing a
  quiz (70%+), +15 KP bonus for a perfect score." (help.readtheory.org/what-are-knowledge-points)
- **Achieve3000** (helpcenter.achieve3000.com): the **5-Step Literacy Routine**
  keeps everything inside one lesson — Ready (poll) → Read (article) → Respond
  (the MC activity on that same article) → Reflect → Write.
  **Lesson gating enforces reading-before-quizzing**: "students must complete
  each lesson step, in order… the primary article text will be blurred until
  students complete the 'Ready' poll." Level adjustment is monthly, not
  per-question: needs "a minimum of four valid multiple-choice activities";
  students "at or below 75%… may not be ready for more complex text."
- **Accelerated Reader** (renaissance.com, support.renaissance.com): quiz scope
  = the whole independently-read book — "Each quiz is written to ensure
  students have read the entire book." Reading Practice Quizzes are one-try.
  Feedback arrives **after the full quiz**: pass/fail iconography (trophy = all
  right), then optional Review Questions where "your answer will be circled and
  in red with an 'X.' The correct answer will be circled in green with a check
  mark" (teacher-gated), plus a TOPS report.
- **CommonLit** (support.commonlit.org): per-text assessment questions,
  evidence-based, one try, 100 points split evenly. Two explicit feedback
  layers: **Guided Reading Mode** — in-text, immediate, answer-until-correct,
  ungraded, and it gates the text ("Once you get the right answer, the next
  part of the text will unlock and un-blur") — vs. **Assessment Questions** at
  the end, auto-scored for MC but released only after teacher grading.
- **Newsela** (help.newsela.com): "Each level of most Newsela articles has its
  own 4-question reading comprehension quiz." Students "see answer keys after
  submitting a quiz." Plus an embedded layer: **Checks for Understanding** —
  "AI-generated, recall questions embedded within the text… Students must
  answer each check for understanding correctly in order to continue on in the
  text… unlimited tries" (ungraded; 1–4 per text by length).
- **LingQ** (forum.lingq.com official method guide) takes the opposite stance:
  "Comprehension tests and quizzes. Testing what you understood from a lesson
  does not accelerate acquisition. It adds evaluation pressure… Progress is
  measured in known words… not in quiz scores."
- **Spritz/Spreeder**: no comprehension-check feature exists on their official
  pages (verified absence).

**Cross-cutting pattern:** quiz scope = the exact text just read (never other
text); adaptivity operates on the NEXT chunk; feedback = (1) in-chunk
low-stakes answer-until-correct gates, (2) end-of-chunk scored one-try quiz
with post-hoc wrong-answer review. ReadTheory is the only one with live
feedback in the scored layer.

## Q4. Range/chunk picker UI patterns, and what "page" even means

**Picker precedents.**

- **The StoryGraph** (thestorygraph.freshdesk.com): buddy reads pin free-form
  comments "at any page/point in the book"; readalongs = host-defined checkpoint
  forums, "handy… to check in at the end of each chapter." Roadmap posts
  (roadmap.thestorygraph.com) confirm comment threads unlock at **percentage
  milestones** — and document the failure mode of percentage coordinates:
  "the percentage read between formats often doesn't align. This leads to buddy
  read comments appearing out of sync." Progress tracking itself is manual page
  entry ("entering the page you've gotten up to"), with a documented contract:
  "you must track in chronological order" or pages are miscounted.
- **Time-budget chips**: Apple Books' goal picker (counter slider, default
  5 min/day — support.apple.com above). Audible's sleep timer: "Choose a preset
  time or create and save a custom length. Once time is up, your audiobook will
  stop playing" (help.audible.com/s/article/use-timer) — presets + custom only;
  the widely-cited "End of Chapter" timer option is **not** in the official
  article (third-party guides only). Apple Podcasts documents "set a sleep
  timer" without enumerating options (support.apple.com/guide/iphone/iph3a22707a5).
- **No chapter-to-chapter range picker exists in any of the apps surveyed** (see
  Q1 verified absence). The closest primitives are KOReader's "pin one page,"
  readest RSVP's From-Chapter-Start/Resume/Current-Page/Selection, and StoryGraph's
  checkpoint forums.

**"Page" in reflowable readers.**

- **EPUB 3.3** (w3.org/TR/epub-33/): pagination is rendering-time, not content —
  "EPUB publications, unlike print books or PDF files, are designed to change.
  The content flows, or reflows, to fit the screen and to fit the needs of the
  user"; `reflowable` means "reading systems apply dynamic pagination when
  rendering." Static print pages are an optional navigation aid: the
  `page-list` nav "provides navigation to static page boundaries in the
  content… may correspond to a statically paginated source such as print."
- **EPUB CFI** (idpf.org/epub/linking/cfi/epub-cfi.html): defines "an arbitrary
  structural reference that can uniquely identify **any location, or simple
  range of locations**, in an EPUB Publication," with explicit recovery goals
  ("References should be able to recover their target locations through parser
  variations and document revisions"). Ranges are a triple `epubcfi(P,S,E)`;
  character offsets are zero-based UTF-16 positions.
- **Kindle Locations** (amazon.com nodeId=200375680): "Locations are the digital
  answer to page numbers. Changing the text size on Kindle also changes the page
  numbering, but with locations, you return to the same place every time
  regardless of the text size."
- **Apple Books**: no support.apple.com statement that page numbers shift with
  font/layout (community-only — unverified).
- **Readium** (github.com/readium/architecture, models/locators): Locators carry
  `progression` (percent within resource), `totalProgression`, and `position`
  (index in publication); a positions service synthesizes per-resource CFI
  fragments for formats that lack them.
- **epub.js** (futurepress/epub.js, src/locations.js): progress % from CFIs
  spaced by character count (`generate(chars)`, default break 150); also
  `generateFromWords(startCfi, wordCount, count)` — a word-spaced-locations
  primitive, i.e. chunking from any anchor already exists as an OSS idiom.

**Tradeoffs as evidenced:** screen-page numbers are stable only for one
layout/font (Kindle: page numbering changes with text size; EPUB: pagination is
a reading-system decision) → page ranges break under font changes; print
page-lists exist only when the publisher ships them; percentage is
format-unstable across editions (StoryGraph's own admission); stable
coordinates are content-addressed anchors (Locations, CFI, Readium Locators,
epub.js CFI locations). Estimation error grows with coarser anchors; time-based
scopes avoid anchors entirely but depend on a learned reading speed (KOReader
seeds a default until history exists; readest needs ≥5 page events or falls
back to a constant; Kindle states the speed is learned per device).

## Q5. Smart defaults: auto-splitting a book into session-sized chunks

- **Serial Reader** (serialreader.org — the flagship): "Get a new **20 minute
  issue every day**"; "All of the books offered in Serial Reader are
  **unabridged**"; the chunking rationale, in the maker's own words:
  "Dividing up a book in 20 minute daily issues offers several benefits…"
  **Auto-splitting user material is a shipping feature**: "You can add your own
  e-book files… The app will automatically serialize your books, letting you
  read one issue a day just like other books" (EPUB only, beta). The
  **accept-the-next-chunk UX is the default pace, enforced by the free tier**:
  reading ahead ("Next Issue" while reading) is the paid "Read Ahead" premium.
  Store listings corroborate the size: "Each daily issue can be read in **20
  minutes or less**" (App Store, official developer copy).
- **Blinkist** (blinkist.com): scope fixed editorially at production time —
  "key ideas… in 15 minutes"; not computed per user.
- **Medium read time** (help.medium.com, Read-time article): a population
  constant, not personalized — 265 WPM for English ("roughly 265 WPM"), CJK at
  "500 characters/min", plus an image adjustment.
- **Learned-speed defaults**: Kindle Time to Read (per-device learned speed,
  above); KOReader seeds `avg_time = 0.5 * max_sec` (60 s/page) until history
  exists, then uses a capped whole-book mean; readest uses a median of the last
  50 page events (≥5 required) with a locations-based constant fallback.
- **StoryGraph**: no auto-splitting; manual page-entry sessions with a
  chronological-order requirement, plus host-authored readalong checkpoints.
- **Basmo** (basmo.app): markets "Set your routine — Create your personalized
  reading schedule" — no documented minutes→pages computation. Bookly's site is
  a placeholder (dead).
- **readest RSVP**: resume-where-you-left scope (per-book saved position,
  cross-chapter stale positions reset to the synced chapter start) — the
  "continue next time" default, one spine section at a time.

## Apace local facts (today, for framing)

- The trainer's start selector is `'start' | 'cont' | <chapter index>` —
  beginning of book, saved unit offset, or a TOC chapter
  (`src/routes/Train.tsx` ~line 51, `startOffset` in `src/lib/units.ts`). There
  is no end bound: the run always goes to the end of the book, and the quiz
  text is "text this run covered (from the start anchor), set at finish"
  (`src/routes/Train.tsx:49`). This matches the "whole-book quiz" scope of
  Accelerated Reader rather than any session-scoped precedent above.
- Apace already has a stable coordinate system with the property page numbers
  lack: the **unit offset** (dual-script tokenization, latin word = 1 / CJK
  char = 1, `src/lib/units.ts`), with `idxForOffset` mapping offsets back
  through step prefix sums "cross-config invariant" (`src/lib/session.ts:42`).
  Steps are rebuilt anchored at the unit offset when font/line config changes
  mid-session. This is the same design space as Kindle Locations / EPUB CFI
  ranges / epub.js word-spaced locations (Q4).

## Synthesis — 原型建议（主线程，2026-09-20；事实以上文为准，本节是权衡与取舍）

可交互原型：`specs/prototype/range-picker.html`（浏览器直开；A/B/C 三种候选交互并排，实时换算 字数/页数/分钟，迷你书图显示区间与当前阅读位置）。

**统一数据模型（先于一切 UI 之争）**：范围 = 段落锚点 `{from, to}`——与 `toc.para`、Reader `starts[]`、`paraUnitOffset` 同一坐标系，正是上文 Q4 归纳的"内容寻址锚点"（Kindle Locations / EPUB CFI 同性质；Apace 的 unit offset 已具备该稳定性）。「页数」「分钟」只是派生显示：页随字号/行高/页宽漂移（EPUB 3.3 dynamic pagination、Kindle 改字号改页码、StoryGraph 跨格式失步，三源一致）；分钟 = 字数 ÷ 学习到的速度（Kindle/readest/KOReader 先例），无历史时用 Medium 的 CJK 500 字/分 作默认。

**三个候选 × 证据**：

- **A 章节式**（起点章节 + 终点：本章末/下章末/书末）——锚点现成（`toc`），语义自然；无目录的书不可用（部分 PDF/TXT）。
- **B 页数/时长式**（起点=当前阅读处；范围用页步进或 5/10/15/20 分钟芯片）——唯一直击"我只有 X 分钟"的方案；两者都是估计值，必须落段落锚点。Apple Books 时长目标（默认 5 分钟/天）与 Audible 定时器是芯片交互先例。
- **C 快捷块式**（全书按你的速度预切 ≈10 分钟块，一键"下一块"）——Serial Reader 是旗舰先例（每期 ≤20 分钟、自传 EPUB 自动切期、免费层一日一期强制"接受下一块"）；零思考成本，但块边界无语义、依赖 wpm 历史。

**推荐组合**：A+B 融合为训练台的主体（默认展示「从当前阅读处 · 下一章 / 10 分钟 / 15 分钟」三个智能候选芯片——时长按历史 wpm 折算、就近吸附章末；点开可切 章节列表/时长芯片/页数步进 三模式）；C 的「训练下一块」作为阅读屋侧的一击快捷动作。readest 的 RSVP 启动四选项（From Chapter Start / Resume / Current Page / Selection，源码核验）直接支撑"入口给选项而非默认全书"的交互形态。

**用户裁决（2026-09-20）**：A 与 B **并行可选**（不是"无目录才回退 B"）；无目录时 A 段位置灰禁用并说明原因，B 始终可用。已按此实现（RangePicker 三段式，按章节段 disabled + 说明文案）。

**范围末行为**（Q3 的统一架构）：测验范围 = **刚读的那段文本**（现 `quizText` 已是 start→书末的切片，改成 start→end 只是换切片边界）；自适应（如调整下次块大小）作用于下一轮而非本轮；反馈一层计分（现 Quiz 已是 one-try + 逐题回看）。指标卡复用 `TrainerResult` + `coachLine`，加范围上下文（本章/第 N 块 · 字数 · 用时 · 理解率）。

**落点（文件级）**：训练引擎零改动（`session.prepare` 喂 `{...book, text: 切片}` 伪书，seek/状态机/进度照旧）；DS 新增 `RangePicker`（复用 `Segmented` 模式切换 + `Toc` 行样式 + ~40 行迷你书图 CSS，纯 token）；入口两处——`TrainerConfig` 卡片内 + Reader 工具行弹层（Aa 弹层同款）；伴读抽屉的「用本段做闪视训练」升级为「从这里训练到…」。schema 不动（范围是会话态，走导航参数，不落库）。

## Could not verify from primary sources

- Kindle app daily reading goals / streaks / Reading Insights — no Amazon help
  page exists; community threads and third-party write-ups only.
- Kindle Locations under font resize — verbatim confirmed only on the live
  *legacy* help page (nodeId=200375680); current user guides justify locations
  via differing screen sizes without the font-size sentence.
- Apple Books page numbers changing with font/layout — no support.apple.com
  statement; community discussions only.
- Kobo eReader pages-left / time-left header options for ebooks — undocumented
  in help.kobo.com (one search snippet of a features page, unfetched).
- Google Play Books time-left estimates — no official page; only a Google
  community feature request.
- Audible "End of Chapter" timer option and Apple Podcasts option list —
  official pages don't enumerate options; third-party guides only.
- ReadTheory: what the per-answer "live feedback" screen contains (correct
  answer? explanation?) — not in current help docs.
- Achieve3000: whether the Respond step shows per-question feedback and what
  the post-submit results screen shows — teacher-side reports only are
  documented.
- Accelerated Reader: default quiz length (5/10/20 questions) per book level —
  official blog says it, but not verified in fetched pages.
- CommonLit: whether students see correct answers (not just scores) after
  release.
- Readwise Reader: closed source — doc-absence of time estimates / end-of-doc
  summaries is not proof of product-absence; Daily Digest page is client-rendered.
- KOReader wiki pages for statistics/footer — linked from the wiki Home but 404
  (never written); user-facing truth lives in code and menu strings.
- readest RSVP behavior at the true end of book (last spine item) — not traced
  into the UI component handling a missing next section.
- Speed-reading trainers: Spreeder per-exercise word counts/durations and VIP
  drills; Spritz WPM step values and any end-of-session stats; Iris Reading
  lesson structure; Syllable/Outread WPM ranges; 7SR exercises-per-level count
  and whether a comprehension test is ever mandatory.
- Readl, "Rev", ReadQuick — dead or nonexistent primary sources.
- RSVP/reading research on recommended practice-session length or
  words-per-training-session — **no such recommendation exists** in Rayner et
  al. 2016, Rubin & Turano 1992, Forster 1970, or Benedetto et al. 2015.

## Sources

- Kindle: User Guide PDFs (d1ergij2b6wmg5.cloudfront.net/EP/Kindle_User_Guide_EN-US.pdf, …/EC/…) — downloaded and text-extracted; amazon.com/gp/help/customer/display.html?nodeId=TT200NNkr2BE4Jnsy9 (Kindle for Web); amazon.com/gp/help/customer/display.html?nodeId=200375680 (Locations, legacy page); play.google.com/store/apps/details?id=com.amazon.kindle
- Apple Books: support.apple.com/guide/iphone/set-reading-goals-iph6013e96f4/ios; /guide/books/set-reading-goals-ibks7c41beea/mac; /guide/iphone/read-books-iphc1af7c57/ios
- Kobo: help.kobo.com/hc/en-us/articles/360020494854; …/4406292712471; …/360017639953; …/360017481254; help.kobo.com/hc/en-us/sections/360003253874-Reading
- Google Play Books: support.google.com/googleplay/answer/185545; blog.google (Reading practice announcement, Jun 2023); play.google.com/store/apps/details?id=com.google.android.apps.books
- KOReader: github.com/koreader/koreader — frontend/apps/reader/modules/readerfooter.lua, plugins/statistics.koplugin/main.lua, frontend/apps/reader/modules/readergoto.lua, readerstatus.lua, plugins/readtimer.koplugin/main.lua (read in full via zread)
- readest: github.com/readest/readest — apps/readest-app/src/app/reader/components/ProgressBar.tsx, services/statistics/statisticsDb.ts, services/rsvp/RSVPController.ts, RSVPStartDialog.tsx, services/statistics/trackerCore.ts, app/library/utils/libraryUtils.ts
- Readwise Reader: docs.readwise.io/reader/docs/faqs/{navigation,appearance,filtered-views,miscellaneous,feed,text-to-speech}
- Trainers: spreeder.com; play.google.com/store/apps/details?id=com.ereflect.spreeder; 7speedreading.com/help/help_files/{about-the-courses,triple-your-reading-speed,test-yourself}.html; accelereadapp.com; spritz.com; outreadapp.com; syllableapp.com; irisreading.com (+ /product/speed-reading-foundation-course/)
- Research: Rayner et al. 2016, journals.sagepub.com/doi/10.1177/1529100615623267 (full text); Rubin & Turano 1992, sciencedirect.com/science/article/abs/pii/004269899290032E; Forster 1970, link.springer.com/article/10.3758/BF03210208; Benedetto et al. 2015, sciencedirect.com/science/article/abs/pii/S0747563214007663; Rayner 1998, doi.org/10.1037/0033-2909.124.3.372
- Quizzing: readtheory.org; help.readtheory.org/{locating-and-analyzing-pretest-scores,activities,what-are-knowledge-points}; helpcenter.achieve3000.com/hc/en-us/articles/{360063217413,4403652336787,360061400234,4880580951955,1500002945802}; renaissance.com/products/accelerated-reader; support.renaissance.com/s/article/{How-to-Take-Accelerated-Reader-Quizzes-Students-1752608941533,How-Students-Read-Articles-and-Take-Quizzes-1752608943589}; support.commonlit.org/article/{424,395,388,673}; help.newsela.com/en/articles/{13656229,13656036}; forum.lingq.com/t/the-lingq-method-how-languages-are-really-learned/2621299
- Patterns/specs: w3.org/TR/epub-33/ (§8.2 layout/flow, §7.4.1/§7.4.3 page-list); idpf.org/epub/linking/cfi/epub-cfi.html (§1.1 goals, §3.1.4, §3.4, §3.5); github.com/readium/architecture (models/locators, models/locators/positions); github.com/futurepress/epub.js (src/locations.js); thestorygraph.freshdesk.com/support/solutions/articles/{79000141943,79000142013}; roadmap.thestorygraph.com; serialreader.org (+ /faqs/, App Store id1077180804, Play org.mschmitt.serialreader); blinkist.com/index; help.medium.com/hc/en-us/articles/214991667-Read-time; help.audible.com/s/article/use-timer; support.apple.com/guide/iphone/iph3a22707a5; basmo.app
- Apace local: src/routes/Train.tsx, src/lib/units.ts, src/lib/session.ts, src/lib/quiz.ts
