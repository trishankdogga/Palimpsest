import { useEffect, useState } from 'react'
import { buildCells, runsAt, stats, textAt } from './history.js'

const BARS = 80

// Groups the edits into bars: how much was written and erased in each slice.
function rhythm(ops) {
  const count = Math.min(BARS, ops.length)
  return Array.from({ length: count }, (_, i) => {
    const slice = ops.slice(
      Math.floor((i * ops.length) / count),
      Math.floor(((i + 1) * ops.length) / count),
    )
    return {
      // Array.from counts an emoji as one character, matching the stats below.
      added: slice.reduce((sum, op) => sum + Array.from(op.ins).length, 0),
      removed: slice.reduce((sum, op) => sum + Array.from(op.del).length, 0),
    }
  })
}

function formatPause(ms) {
  const seconds = Math.round(ms / 1000)
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`
}

function Replay({ doc, onRestore }) {
  const total = doc.ops.length
  const [step, setStep] = useState(total)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [ghosts, setGhosts] = useState(true)

  const cells = buildCells(doc)
  const { typed, erased, longestPause } = stats(doc)
  const bars = rhythm(doc.ops)
  const tallest = Math.max(1, ...bars.map((b) => Math.max(b.added, b.removed)))

  useEffect(() => {
    if (!playing) return
    // Keep the writer's rhythm, but cut long pauses short.
    const gap = step > 0 && step < total ? doc.ops[step].t - doc.ops[step - 1].t : 120
    const timer = setTimeout(() => {
      setStep(step + 1)
      if (step + 1 >= total) setPlaying(false)
    }, Math.min(Math.max(gap, 30), 700) / speed)
    return () => clearTimeout(timer)
  }, [playing, step, speed, total, doc.ops])

  if (total === 0) {
    return (
      <p className="empty">
        Nothing to replay yet. Write something, delete a few words, then come back.
      </p>
    )
  }

  function togglePlay() {
    if (!playing && step >= total) setStep(0)
    setPlaying(!playing)
  }

  function scrub(value) {
    setPlaying(false)
    setStep(value)
  }

  const version = textAt(cells, step)

  return (
    <>
      <div className="paper replay" data-testid="replay">
        {runsAt(cells, step).map((run, i) =>
          run.kind === 'erased' ? (
            ghosts && <del key={i}>{run.text}</del>
          ) : (
            <span key={i} className={run.kind}>{run.text}</span>
          ),
        )}
      </div>

      <ul className="legend" aria-label="What the colours mean">
        <li><span className="fresh">Highlighted</span> just typed</li>
        {ghosts && <li><del>Crossed out</del> erased</li>}
        <li><i className="swatch added" /> writing</li>
        <li><i className="swatch removed" /> deleting</li>
      </ul>

      <div className="rhythm" aria-hidden="true">
        {bars.map((bar, i) => (
          <div
            key={i}
            className={i < (step / total) * bars.length ? 'bar past' : 'bar'}
          >
            <span className="added" style={{ height: `${(bar.added / tallest) * 100}%` }} />
            <span className="removed" style={{ height: `${(bar.removed / tallest) * 100}%` }} />
          </div>
        ))}
      </div>

      <input
        className="scrubber"
        type="range"
        min="0"
        max={total}
        value={step}
        aria-label="Moment in writing history"
        aria-valuetext={`Edit ${step} of ${total}`}
        onChange={(event) => scrub(Number(event.target.value))}
      />

      <div className="controls">
        <button className="primary" onClick={togglePlay}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <label>
          Speed{' '}
          <select value={speed} onChange={(event) => setSpeed(Number(event.target.value))}>
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={3}>3×</option>
            <option value={10}>10×</option>
          </select>
        </label>
        <label>
          <input type="checkbox" checked={ghosts} onChange={() => setGhosts(!ghosts)} />{' '}
          Show erased text
        </label>
        <button disabled={version === doc.text} onClick={() => onRestore(version)}>
          Restore this version
        </button>
      </div>

      <dl className="stats">
        <div><dt>Edit</dt><dd>{step} / {total}</dd></div>
        <div><dt>Characters typed</dt><dd>{typed}</dd></div>
        <div><dt>Characters erased</dt><dd>{erased}</dd></div>
        <div><dt>Longest pause</dt><dd>{formatPause(longestPause)}</dd></div>
      </dl>
    </>
  )
}

export default Replay
