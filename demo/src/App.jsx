import { useEffect, useState } from 'react'
import { edit, load, save } from './history.js'
import Replay from './Replay.jsx'
import './App.css'

function App() {
  const [doc, setDoc] = useState(() => load(localStorage))
  const [saved, setSaved] = useState({ doc, ok: true })
  const [mode, setMode] = useState('write')

  // Save shortly after typing stops, and immediately if the page is closing.
  useEffect(() => {
    const persist = () => setSaved({ doc, ok: save(localStorage, doc) })
    const timer = setTimeout(persist, 600)
    window.addEventListener('pagehide', persist)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pagehide', persist)
    }
  }, [doc])

  const status = saved.doc !== doc ? 'Saving' : saved.ok ? 'Saved' : 'Not saved: storage is full or blocked'

  function write(next, caret) {
    const time = Date.now()
    setDoc((current) => edit(current, next, caret, time))
  }

  function restore(version) {
    // Restoring is recorded as one more edit, so no history is lost.
    write(version, version.length)
    setMode('write')
  }

  function startOver() {
    if (window.confirm('Erase the document and its whole history? This cannot be undone.')) {
      setDoc({ base: '', ops: [], text: '' })
      setMode('write')
    }
  }

  return (
    <main className="app">
      <header>
        <div>
          <h1>Palimpsest</h1>
          <p>A notepad that remembers how you wrote it.</p>
        </div>
        <span className={`status ${status === 'Saved' ? 'ok' : 'busy'}`} role="status">
          {status}
        </span>
      </header>

      <nav>
        <button aria-pressed={mode === 'write'} onClick={() => setMode('write')}>
          Write
        </button>
        <button aria-pressed={mode === 'replay'} onClick={() => setMode('replay')}>
          Replay
        </button>
        <button className="reset" onClick={startOver}>
          Start over
        </button>
      </nav>

      {mode === 'write' ? (
        <textarea
          className="paper"
          aria-label="Document"
          placeholder="Start writing. Change your mind. Then press Replay."
          value={doc.text}
          onChange={(event) => write(event.target.value, event.target.selectionEnd)}
          autoFocus
        />
      ) : (
        <Replay doc={doc} onRestore={restore} />
      )}
    </main>
  )
}

export default App
