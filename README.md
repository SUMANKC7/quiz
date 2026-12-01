# Quiz Host

A lightweight, zero-build static web application for hosting live multi-round quizzes. It runs directly in any modern browser and stores game progress in `localStorage`.

## Project Structure

```text
quiz-host/
├── index.html          # App shell and script imports
├── style.css           # Responsive styling and focus-mode layout
├── app.js              # Routing, timers, PIN lock, media loader, and state
├── favicon.png         # App icon
├── data/
│   ├── general.js      # General round questions (by category)
│   ├── buzzer.js       # Buzzer round questions (by category)
│   ├── rapid.js        # Rapid fire round questions (by team)
│   └── additional.js   # Tie-breaker / replacement questions
└── media/              # Images, audio, and video assets for Audio/Visual questions
```

---

## How to Run

Because extensionless media paths (such as `"media/que1"`) are resolved using `fetch(..., { method: 'HEAD' })`, serve the folder over a local HTTP server rather than opening `index.html` directly via `file://`:

```bash
# Using Node.js
npx serve .

# Or using Python
python -m http.server 8000
```

Then open the local URL (for example, `http://localhost:8000`) in your browser.

---

## How the Application Works

### Rounds

1. **General round** (`data/general.js`)
   - Organized by category (e.g., Tech, Science, Math, GK, Audio/Visual).
   - Selecting a category opens a numbered question grid. Completed questions are marked with a checkmark (`✓`), and each category card shows `X of Y done`.

2. **Buzzer round** (`data/buzzer.js`)
   - Questions are grouped by category in `BUZZER_QUESTIONS` and automatically interleaved round-robin across categories (1st question from each category, then 2nd from each, and so on) into a single sequential flow.
   - Clicking **Start** jumps directly to the first unfinished question.

3. **Rapid fire round** (`data/rapid.js`)
   - Organized by team (e.g., Team A, Team B).
   - Instead of a single "Mark as done" button, each question has **Correct**, **Incorrect**, and **Pass** buttons.
   - Selecting an outcome records it, updates the team's summary counts, and automatically advances to the next unanswered question (wrapping around to revisit passed questions).
   - Unlike General and Buzzer rounds, the Rapid Fire stopwatch persists across questions for that team's run until paused, reset, or you leave the round.

4. **Additional questions** (`data/additional.js`)
   - A flat list of tie-breaker or replacement questions with inline **Show answer** / **Hide answer** toggles.

### Host Controls & Features

- **Answer Toggle**: Click **Show answer** / **Hide answer** to reveal or conceal the answer box.
- **Question Timer**: Each question view includes a `00:00` count-up stopwatch with **Start/Pause** and **Reset** controls.
- **Focus Mode & Host PIN**: Click the floating eye icon in the bottom-right corner (`Hide all other UI`) to hide the header, timer, answer, and control buttons—leaving only the question and media visible for screen sharing or projection. Exiting Focus Mode prompts for a **Host PIN** (set the first time you exit Focus Mode and stored in `localStorage`) so participants cannot accidentally reveal answers.
- **Navigation**: Use the **Back** button in the header (or swipe left on touch devices) to return to the previous screen.
- **Reset Game**: Click **Reset** in the top-left header to clear all saved progress, Rapid Fire results, and the Host PIN from `localStorage`.

---

## How to Update Questions for Hosting

All questions are stored as plain JavaScript files inside `data/`. No build step is required—edit the files, save, and refresh the browser.

> [!TIP]
> Progress is saved in `localStorage` by category/team and question index. After editing, reordering, or replacing questions, click **Reset** in the app header before starting your quiz so old completion states do not carry over.

### 1. General & Buzzer Rounds (`data/general.js`, `data/buzzer.js`)

Both files define a global object (`window.GENERAL_QUESTIONS` and `window.BUZZER_QUESTIONS`) mapping category names to arrays of questions:

```js
window.GENERAL_QUESTIONS = {
  "Tech": [
    ["Your question text here?", "Expected answer"],
    ["Question with media?", "Expected answer", "media/example.png"]
  ],
  "New Category": [
    ["Another question?", "Another answer"]
  ]
};
```

- Each question entry is `[question, answer]` or `[question, answer, mediaPath]`.
- You can freely add, rename, or remove categories and questions.
- *(Note: The Buzzer round card on the home screen displays `'15 questions'` as static text in `app.js`, though the round itself will run all questions present in `BUZZER_QUESTIONS`.)*

### 2. Rapid Fire Round (`data/rapid.js`)

`data/rapid.js` defines `window.RAPID_QUESTIONS`, mapping team names to arrays of `[question, answer]` (or `[question, answer, mediaPath]`):

```js
window.RAPID_QUESTIONS = {
  "Team A": [
    ["Question 1?", "Answer 1"],
    ["Question 2?", "Answer 2"]
  ],
  "Team B": [
    ["Question 1?", "Answer 1"]
  ]
};
```

You can add or rename teams by changing the object keys.

### 3. Additional Questions (`data/additional.js`)

`data/additional.js` defines `window.ADDITIONAL_QUESTIONS` as a flat array of `[question, answer]` pairs:

```js
window.ADDITIONAL_QUESTIONS = [
  ["Tie-breaker question?", "Answer"]
];
```

### 4. Adding Media (Images, Audio, Video)

1. Place your media file inside the `media/` directory.
2. Supported formats:
   - **Images**: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`
   - **Video**: `.mp4`, `.webm`
   - **Audio**: `.mp3`, `.wav`, `.ogg`, `.m4a`
3. Reference the file as the 3rd element in the question array, ideally including the file extension:
   ```js
   ["Identify the logo on the screen.", "Anaconda", "media/que1.png"]
   ```
   If the extension is omitted (e.g., `"media/que1"`), the app automatically probes the supported extensions over HTTP.
