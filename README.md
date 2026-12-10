# Palimpsest

**A notepad that remembers how you wrote it.**

A *palimpsest* is a manuscript page that was scraped clean and written over, where the old
writing still shows through. This app does the same with your notes: it keeps every edit, so
you can play your writing back and see what you deleted along the way.

## What you can do

- **Write** in a plain notepad. It saves automatically and shows a word count.
- **Replay** your writing like a video, at 0.5×, 1×, 3× or 10× speed.
- **See what you erased**, shown crossed out in red.
- **Scrub** to any moment with the slider, and **restore** that version.
- **Download** your text as a `.txt` file.

Everything stays in your browser (`localStorage`). There is no server and no account.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
cd demo
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

| Command         | What it does                         |
| --------------- | ------------------------------------ |
| `npm run dev`   | Start the app while you work on it   |
| `npm test`      | Check that the history logic is right |
| `npm run lint`  | Check code style                     |
| `npm run build` | Make the production version          |

## How it works

The app does not save a copy of the whole document each time you type. It saves only **what
changed**:

```js
{ at: 3, del: '', ins: 'l', t: 1700000000000 }
// at position 3, delete nothing, insert "l", at this time
```

Typing `helo` and then fixing it to `hello` adds exactly that one edit. To show any earlier
moment, the app starts from the beginning and applies the edits up to that point.

To keep storage small, only the latest 4,000 edits are kept. Older ones are merged into the
starting text.

## Where things are

| File                         | What is inside                                   |
| ---------------------------- | ------------------------------------------------ |
| `demo/src/App.jsx`           | The main screen: writing, saving, downloading    |
| `demo/src/Replay.jsx`        | The replay screen: playback, slider, statistics  |
| `demo/src/history.js`        | The logic that records and rebuilds edits        |
| `demo/src/App.css`           | How the app looks                                |
| `demo/src/index.css`         | Colours, including dark mode                     |
| `demo/tests/history.test.js` | Tests for `history.js`                           |

Built with React and Vite.
