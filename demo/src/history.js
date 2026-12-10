// A document is { base, ops, text }.
// `base` is where the recorded history starts, `text` is what it says now,
// and each op is one edit: at position `at`, `del` was replaced by `ins`.
// Positions count code points, so emoji are never split in half.

export const TEXT_KEY = 'Document' // same key the first version of the app used
export const HISTORY_KEY = 'Palimpsest.history'
export const MAX_OPS = 4000

// `caret` is the cursor position after the edit. It settles ambiguous cases,
// such as which "l" was typed when "helo" becomes "hello".
export function diff(prev, next, caret = next.length) {
  const a = Array.from(prev)
  const b = Array.from(next)
  const maxSuffix = Math.min(a.length, Array.from(next.slice(caret)).length)

  let end = 0
  while (end < maxSuffix && a[a.length - 1 - end] === b[b.length - 1 - end]) end++

  let at = 0
  const maxPrefix = Math.min(a.length, b.length) - end
  while (at < maxPrefix && a[at] === b[at]) at++

  return {
    at,
    del: a.slice(at, a.length - end).join(''),
    ins: b.slice(at, b.length - end).join(''),
  }
}

// Performs one edit on a piece of text.
export function applyOp(text, { at, del, ins }) {
  const chars = Array.from(text)
  chars.splice(at, Array.from(del).length, ...Array.from(ins))
  return chars.join('')
}

// Records a change: returns a new document with one more op in its history.
export function edit(doc, next, caret, time) {
  if (next === doc.text) return doc
  let base = doc.base
  let ops = [...doc.ops, { ...diff(doc.text, next, caret), t: time }]
  // Fold the oldest edits into the base so storage cannot grow forever.
  while (ops.length > MAX_OPS) {
    base = applyOp(base, ops[0])
    ops = ops.slice(1)
  }
  return { base, ops, text: next }
}

// Every character that has ever existed, in document order, tagged with the
// step that created it (`born`) and the step that erased it (`died`).
export function buildCells({ base, ops }) {
  const cells = Array.from(base, (ch) => ({ ch, born: 0, died: Infinity }))
  ops.forEach((op, i) => {
    const step = i + 1
    let index = 0
    let live = 0
    while (index < cells.length) {
      if (cells[index].died === Infinity) {
        if (live === op.at) break
        live++
      }
      index++
    }
    let remaining = Array.from(op.del).length
    while (remaining > 0 && index < cells.length) {
      if (cells[index].died === Infinity) {
        cells[index].died = step
        remaining--
      }
      index++
    }
    const added = Array.from(op.ins, (ch) => ({ ch, born: step, died: Infinity }))
    // concat-style insert: spreading a huge paste into splice() can overflow.
    const tail = cells.splice(index)
    for (const cell of added) cells.push(cell)
    for (const cell of tail) cells.push(cell)
  })
  return cells
}

// What the document said after the first `step` edits.
export function textAt(cells, step) {
  let out = ''
  for (const c of cells) if (c.born <= step && c.died > step) out += c.ch
  return out
}

// Neighbouring characters with the same state, merged for cheap rendering.
export function runsAt(cells, step) {
  const runs = []
  for (const c of cells) {
    if (c.born > step) continue
    const kind = c.died <= step ? 'erased' : step > 0 && c.born === step ? 'fresh' : 'kept'
    const last = runs[runs.length - 1]
    if (last && last.kind === kind) last.text += c.ch
    else runs.push({ kind, text: c.ch })
  }
  return runs
}

export function countText(text) {
  const trimmed = text.trim()
  return {
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    characters: Array.from(text).length,
  }
}

// Totals across the whole history, shown under the replay.
export function stats({ ops }) {
  let typed = 0
  let erased = 0
  let longestPause = 0
  ops.forEach((op, i) => {
    typed += Array.from(op.ins).length
    erased += Array.from(op.del).length
    if (i > 0) longestPause = Math.max(longestPause, op.t - ops[i - 1].t)
  })
  return { typed, erased, longestPause }
}

// `storage` is the browser's localStorage (or a stand-in during tests).
export function load(storage) {
  let text = ''
  try {
    text = storage.getItem(TEXT_KEY) ?? ''
    const saved = JSON.parse(storage.getItem(HISTORY_KEY))
    // Only trust a history that actually leads to the saved text.
    if (saved && saved.ops.reduce(applyOp, saved.base) === text) {
      return { base: saved.base, ops: saved.ops, text }
    }
  } catch {
    // Unreadable or blocked storage: start a fresh history.
  }
  return { base: text, ops: [], text }
}

export function save(storage, { base, ops, text }) {
  try {
    storage.setItem(TEXT_KEY, text)
  } catch {
    return false
  }
  try {
    storage.setItem(HISTORY_KEY, JSON.stringify({ base, ops }))
  } catch {
    return false
  }
  return true
}
