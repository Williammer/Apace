#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import process from 'node:process'

const TARGETS = {
  app: { entryPath: '/library', spec: 'bombadil/app.spec.ts' },
  library: { entryPath: '/library', spec: 'bombadil/library.spec.ts' },
  reader: { entryPath: '/library', spec: 'bombadil/reader.spec.ts' },
  trainer: { entryPath: '/library', spec: 'bombadil/trainer.spec.ts' },
}

const SUBMODES = new Set(['test', 'fuzz', 'shrink', 'reproduce'])
const TRACE_MODES = new Set(['shrink', 'reproduce'])
const INSPECT_MODES = new Set(['test', 'reproduce'])

function shiftMatching(args, pred, fallback) {
  return args.length > 0 && pred(args[0]) ? args.shift() : fallback
}

function parseCli(argv) {
  const args = [...argv]
  const mode = shiftMatching(args, (a) => SUBMODES.has(a), 'test')
  const targetKey = shiftMatching(args, (a) => Object.hasOwn(TARGETS, a), 'app')
  const traceInput = TRACE_MODES.has(mode)
    ? shiftMatching(args, (a) => !a.startsWith('-'), null)
    : null
  return { mode, targetKey, traceInput, passthrough: args }
}

function listenOn(port) {
  return new Promise((resolve, reject) => {
    const srv = net.createServer()
    srv.unref()
    srv.on('error', reject)
    srv.listen(port, '127.0.0.1', () => {
      const addr = srv.address()
      const chosen = typeof addr === 'object' && addr ? addr.port : port
      srv.close(() => resolve(chosen))
    })
  })
}

async function findFreePort(preferred = 5299) {
  try {
    return await listenOn(preferred)
  } catch {
    return listenOn(0)
  }
}

async function probeHttp(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(1200) })
    return res.ok
  } catch {
    return false
  }
}

async function waitForHttp(url, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await probeHttp(url)) return
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(`Timed out waiting for Vite server at ${url}`)
}

function routeFromState(st) {
  const urlStr = st.metadata.state.url
  return typeof urlStr === 'string' && URL.canParse(urlStr)
    ? new URL(urlStr).pathname
    : null
}

function formatViolation(step, v) {
  return {
    step,
    name: v.name || 'unknown',
    pretty: JSON.stringify(v.violation),
  }
}

function violationsFromState(st) {
  const arr = Array.isArray(st.violations) ? st.violations : []
  return arr.map((v) => formatViolation(st.index, v))
}

function collectStateTelemetry(states) {
  const routes = new Set(states.map(routeFromState).filter(Boolean))
  const violations = states.flatMap(violationsFromState)
  return { stateCount: states.length, routes: [...routes], violations }
}

function readTraceJsonLines(bombadilBin, outFile) {
  if (!fs.existsSync(outFile)) return null
  const res = spawnSync(bombadilBin, ['trace', outFile, '--json'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  return res.status === 0 ? res.stdout.trim() : null
}

function summarizeTrace(bombadilBin, outFile) {
  const raw = readTraceJsonLines(bombadilBin, outFile)
  if (!raw) return null
  try {
    const states = raw
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
    return collectStateTelemetry(states)
  } catch {
    return null
  }
}

function resolveOutFile(targetKey, mode, passthrough) {
  const flagIdx = passthrough.indexOf('--output-path')
  if (flagIdx >= 0) return { outFile: passthrough[flagIdx + 1], custom: true }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  return {
    outFile: path.join(
      'test-results',
      'bombadil',
      `${targetKey}-${mode}-${stamp}.bin`,
    ),
    custom: false,
  }
}

function addDefaultFlag(cmdArgs, passthrough, names, ...tokens) {
  if (!names.some((n) => passthrough.includes(n))) {
    cmdArgs.push(...tokens)
  }
}

function requireTraceInput(traceInput, mode) {
  if (!traceInput) throw new Error(`Missing <trace-file> for ${mode}`)
  return traceInput
}

const MODE_BUILDERS = {
  fuzz: (ctx, cmdArgs) => {
    cmdArgs.push('fuzz')
    addDefaultFlag(
      cmdArgs,
      ctx.passthrough,
      ['--parallelism'],
      '--parallelism',
      '4',
    )
    addDefaultFlag(cmdArgs, ctx.passthrough, ['--swarm'], '--swarm')
    addDefaultFlag(
      cmdArgs,
      ctx.passthrough,
      ['--exit-on-violation'],
      '--exit-on-violation',
    )
    addDefaultFlag(
      cmdArgs,
      ctx.passthrough,
      ['--time-limit-fuzz'],
      '--time-limit-fuzz',
      '60s',
    )
    addDefaultFlag(
      cmdArgs,
      ctx.passthrough,
      ['--time-limit-run'],
      '--time-limit-run',
      '25s',
    )
  },
  shrink: (ctx, cmdArgs) => {
    cmdArgs.push(
      'shrink',
      '--trace',
      requireTraceInput(ctx.traceInput, 'shrink'),
    )
    addDefaultFlag(
      cmdArgs,
      ctx.passthrough,
      ['--parallelism'],
      '--parallelism',
      '4',
    )
    addDefaultFlag(
      cmdArgs,
      ctx.passthrough,
      ['--time-limit'],
      '--time-limit',
      '45s',
    )
  },
  reproduce: (ctx, cmdArgs) => {
    cmdArgs.push(
      'test',
      '--reproduce',
      requireTraceInput(ctx.traceInput, 'reproduce'),
    )
  },
  test: (ctx, cmdArgs) => {
    cmdArgs.push('test')
    addDefaultFlag(
      cmdArgs,
      ctx.passthrough,
      ['--exit-on-violation'],
      '--exit-on-violation',
    )
    addDefaultFlag(
      cmdArgs,
      ctx.passthrough,
      ['--time-limit'],
      '--time-limit',
      '40s',
    )
  },
}

function buildBombadilArgs(ctx) {
  const cmdArgs = ['browser']
  MODE_BUILDERS[ctx.mode](ctx, cmdArgs)
  if (!process.env.BOMBADIL_HEADED) {
    addDefaultFlag(cmdArgs, ctx.passthrough, ['--headless'], '--headless')
  }
  addDefaultFlag(cmdArgs, ctx.passthrough, ['--width'], '--width', '1280')
  addDefaultFlag(cmdArgs, ctx.passthrough, ['--height'], '--height', '800')
  addDefaultFlag(
    cmdArgs,
    ctx.passthrough,
    ['--output-path-overwrite'],
    '--output-path-overwrite',
  )
  if (!ctx.customOut) cmdArgs.push('--output-path', ctx.outFile)
  cmdArgs.push(...ctx.passthrough, ctx.originUrl, ctx.spec)
  return cmdArgs
}

function logViolations(violations) {
  for (const v of violations) {
    console.error(
      `[bombadil] violation @ step ${v.step}: ${v.name}\n${v.pretty}`,
    )
  }
}

function reportSummary(summary, exitCode) {
  if (!summary) return exitCode
  console.log(
    `[bombadil] trace summary: states=${summary.stateCount} routes=${JSON.stringify(summary.routes)} violations=${summary.violations.length}`,
  )
  logViolations(summary.violations)
  if (exitCode === 0 && summary.stateCount <= 1) {
    console.error('[bombadil] ERROR: zero-depth trace detected (states <= 1).')
    return 2
  }
  return exitCode
}

async function spawnViteServer(cwd) {
  const port =
    Number(process.env.BOMBADIL_PORT || 0) || (await findFreePort(5299))
  const baseOrigin = `http://127.0.0.1:${port}`
  const viteBin = path.join(cwd, 'node_modules', '.bin', 'vite')
  const viteProc = spawn(
    viteBin,
    ['--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { cwd, stdio: ['ignore', 'pipe', 'pipe'] },
  )
  await waitForHttp(`${baseOrigin}/`)
  return { baseOrigin, viteProc }
}

async function resolveExistingOrigin() {
  if (process.env.BOMBADIL_URL)
    return process.env.BOMBADIL_URL.replace(/\/$/, '')
  const reuseLocal =
    !process.env.BOMBADIL_PORT && (await probeHttp('http://localhost:5173/'))
  return reuseLocal ? 'http://localhost:5173' : null
}

async function ensureServer(cwd) {
  const existing = await resolveExistingOrigin()
  if (existing) return { baseOrigin: existing, viteProc: null }
  return spawnViteServer(cwd)
}

function stopServer(viteProc) {
  if (!viteProc?.pid) return
  try {
    process.kill(viteProc.pid, 'SIGTERM')
  } catch {
    // Already exited
  }
}

function runProcess(bin, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd, stdio: 'inherit' })
    child.on('error', reject)
    child.on('close', (code) => resolve(code ?? 1))
  })
}

async function main() {
  const cli = parseCli(process.argv.slice(2))
  const target = TARGETS[cli.targetKey]
  const cwd = process.cwd()
  const bombadilBin = path.join(cwd, 'node_modules', '.bin', 'bombadil')
  const { outFile, custom } = resolveOutFile(
    cli.targetKey,
    cli.mode,
    cli.passthrough,
  )
  const { baseOrigin, viteProc } = await ensureServer(cwd)

  try {
    const originUrl = `${baseOrigin}${target.entryPath}`
    const cmdArgs = buildBombadilArgs({
      mode: cli.mode,
      originUrl,
      spec: target.spec,
      traceInput: cli.traceInput,
      outFile,
      customOut: custom,
      passthrough: cli.passthrough,
    })
    console.log(
      `[bombadil] mode=${cli.mode} target=${cli.targetKey} url=${originUrl} out=${outFile}`,
    )
    const exitCode = await runProcess(bombadilBin, cmdArgs, cwd)
    process.exitCode = INSPECT_MODES.has(cli.mode)
      ? reportSummary(summarizeTrace(bombadilBin, outFile), exitCode)
      : exitCode
  } finally {
    stopServer(viteProc)
  }
}

main().catch((err) => {
  console.error('[bombadil] fatal:', err)
  process.exit(1)
})
