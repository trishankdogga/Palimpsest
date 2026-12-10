// Run with: npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_OPS, applyOp, buildCells, countText, diff, edit, load, runsAt, save, stats, textAt,
} from '../src/history.js'

const empty = { base: '', ops: [], text: '' }

// Builds a document by "typing" each version in turn, one second apart.
function write(...versions) {
  return versions.reduce((doc, text, i) => edit(doc, text, text.length, i * 1000), empty)
}

// A stand-in for localStorage.
function fakeStorage() {
  const items = new Map()
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
  }
}

test('diff finds what was inserted, using the cursor to pick the position', () => {
  assert.deepEqual(diff('helo', 'hello', 4), { at: 3, del: '', ins: 'l' })
})

test('applying a diff turns the old text into the new one', () => {
  for (const [before, after] of [['', 'abc'], ['abc', ''], ['the cat', 'the dog'], ['a🙂b', 'a🙃b']]) {
    assert.equal(applyOp(before, diff(before, after)), after)
  }
})

test('every earlier version can be rebuilt', () => {
  const versions = ['Hello', 'Hello world', 'Hello', 'Hello there 👋']
  const cells = buildCells(write(...versions))
  versions.forEach((text, i) => assert.equal(textAt(cells, i + 1), text))
  assert.equal(textAt(cells, 0), '')
})

test('replay marks erased and freshly typed text', () => {
  const cells = buildCells(write('cat', 'ca', 'cab'))
  assert.deepEqual(runsAt(cells, 3), [
    { kind: 'kept', text: 'ca' },
    { kind: 'erased', text: 't' },
    { kind: 'fresh', text: 'b' },
  ])
})

test('an unchanged text adds nothing to the history', () => {
  const doc = write('same')
  assert.equal(edit(doc, 'same', 4, 5000), doc)
})

test('old edits are folded away once the history is full', () => {
  let doc = empty
  for (let i = 1; i <= MAX_OPS + 5; i++) doc = edit(doc, 'x'.repeat(i), i, i)
  assert.equal(doc.ops.length, MAX_OPS)
  assert.equal(doc.base, 'xxxxx')
  assert.equal(textAt(buildCells(doc), MAX_OPS), doc.text)
})

test('stats count emoji as one character', () => {
  assert.deepEqual(stats(write('hi 👋', 'hi')), { typed: 4, erased: 2, longestPause: 1000 })
})

test('countText counts words and characters', () => {
  assert.deepEqual(countText(''), { words: 0, characters: 0 })
  assert.deepEqual(countText('  \n '), { words: 0, characters: 4 })
  assert.deepEqual(countText('one  two\nthree 👋'), { words: 4, characters: 16 })
})

test('a saved document loads back with its history', () => {
  const storage = fakeStorage()
  const doc = write('draft', 'final')
  assert.equal(save(storage, doc), true)
  assert.deepEqual(load(storage), doc)
})

test('a history that does not match the saved text is discarded', () => {
  const storage = fakeStorage()
  save(storage, write('draft'))
  storage.setItem('Document', 'changed elsewhere')
  assert.deepEqual(load(storage), { base: 'changed elsewhere', ops: [], text: 'changed elsewhere' })
})
