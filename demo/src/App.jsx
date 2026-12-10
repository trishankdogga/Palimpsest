import { useEffect, useState } from 'react'
import { countText, edit, load, save } from './history.js'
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

  const { words, characters } = countText(doc.text)

  // Saves the current text to the user's computer as a plain text file.
  function download() {
    const url = URL.createObjectURL(new Blob([doc.text], { type: 'text/plain' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'palimpsest.txt'
    link.click()
    URL.revokeObjectURL(url)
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

      <p className="how">
        <strong>How it works:</strong> type in <em>Write</em>, then open <em>Replay</em> to watch
        your text being written, including everything you deleted. It all stays in this browser.
      </p>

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
        <>
          <textarea
            className="paper"
            aria-label="Document"
            placeholder="Start writing. Change your mind. Then press Replay."
            value={doc.text}
            onChange={(event) => write(event.target.value, event.target.selectionEnd)}
            autoFocus
          />
          <div className="footer">
            <span>
              {words} {words === 1 ? 'word' : 'words'} · {characters}{' '}
              {characters === 1 ? 'character' : 'characters'}
            </span>
            <button disabled={!doc.text} onClick={download}>
              Download .txt
            </button>
          </div>
        </>
      ) : (
        <Replay doc={doc} onRestore={restore} />
      )}
    </main>
  )
}

export default App
