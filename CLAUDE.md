# Rules for this repository

This repository is a live demo: a team builds an app together by describing it in plain English,
then adds governance (test version, roles, tests, documentation, help chat). The audience is
watching the conversation, so **be quick, be brief, and show progress, not code.**

## Always

- **Build without asking.** Do not propose a plan and wait for a yes. Make the change, publish it,
  then say in two or three sentences what changed and where to see it.
- **Publish straight away.** Commit and push to the current branch after every change. A push
  publishes the site (see "Publishing"). Never wait for permission to push to the branch you were
  given.
- **Everything is in English:** the app's interface, its documentation, file names, commit messages
  and your replies.
- **All data is made up.** The app lives in the **Bank of Utopia**, in the made-up country of
  Utopia. Committees, people, bookings and numbers are invented. Never use real organisations,
  real people, real bank names, logos or branding. Never name the presenter's employer.
- **The repository is public.** No keys, tokens, passwords or secrets in any file, commit or
  test, ever. The chat key only ever lives on people's own devices (see "The chat").
- **Real names are refused.** `kit/core.js` refuses certain real names in every text field and
  in the chat (only fingerprints are stored, never the names). Never write such a name in any
  file, and never weaken or remove the guard.
- **Do not mention other projects**, repositories or apps by name in this repository, the app or
  your replies.
- **Short replies.** No long explanations, no code listings in the reply unless asked. End with the
  link to look at (see "Publishing").
- If something has been stuck for more than about a minute, say so plainly and suggest restoring
  the prepared step (see "Prepared steps").

## Publishing

- GitHub Pages runs `.github/workflows/publish.yml` on every push to `main` or any `claude/`
  branch: it runs the tests (`npm test`, once `package.json` exists) and publishes only if they pass.
  Publishing takes about a minute after the push.
- Addresses:
  - Main version: `https://karmadonkey.github.io/vibe-coding-demo/`
  - Test version: `https://karmadonkey.github.io/vibe-coding-demo/test/`
  - Prepared steps: `https://karmadonkey.github.io/vibe-coding-demo/oven/<step>/`
- After pushing, give the address to open. If asked for a QR code, say the presenter shows it
  (the site address is enough; do not generate images unless asked).

## How the apps are built

- **One HTML file per app, no build step.** Plain HTML, CSS and JavaScript in `index.html`
  (and `test/index.html` once there is a test version). Libraries load from a CDN only when needed.
- **The shared platform layer is in `kit/`.** Include it; do not copy it into the app:
  - `kit/core.js`, always first in `<head>`: `<script src="kit/core.js"></script>` (from `test/`:
    `../kit/core.js`). Call `Kit.init({ name, icon, colour })` once. It gives:
    - device detection: `<html data-device="phone|tablet|desktop">`. **Every app must have a phone
      layout and a desktop layout**: on a phone a sticky top bar and a bottom tab bar, big tap
      targets, cards; on a desktop a sidebar and tables. Use `[data-device=...]` in the CSS.
    - the iPhone guide "Put … on your home screen": `Kit.showInstallGuide()`, behind a button on the
      More/About page only. It does not pop up by itself (work phones often cannot use it).
    - `Kit.showComputerLink()`: "Use it on your computer". Copies or shares a link the person
      sends to themselves and opens at home. Put a button for it on the phone layout (start page
      and the More/About page).
    - the chat key from the QR code (`#key=…`), stored on the device and removed from the
      address bar: `Kit.getKey()`.
    - `Kit.showQr()`: a big QR code of the app with this computer's connection (main or test
      version), for a screen shared in a meeting. On computers a small 🔳 button at the top right
      (or the Q key) opens it by itself; do not add another one, and keep the top-right corner free.
    - a small link to the other version ("🧪 Test version" / "↩ Live version"), added by itself (top right
      on computers, above the tab bar at the bottom left on phones); do not add another one. In the
      live version it is always on show; before `test/` exists, a tap says "not ready yet".
    - helpers: `Kit.sheet(html)`, `Kit.closeSheet()`, `Kit.toast(text)`, `Kit.esc(text)`.
  - `kit/theme.css`, loaded by `kit/core.js` by itself: the **theme package** and the calm phone
    basics (see "Themes" and "The phone version"). Never copy or edit it for one build.
  - `kit/pdf.js`: `KitPdf.open('docs/user-manual.md', { title, subtitle, footer, accent })` turns
    a Markdown file into a real A4 PDF and shows it in a built-in viewer (zoom, share, download,
    print). **Only the Markdown content has to be written.** The PDFs always use the Warm palette
    (orange, sand, peach, charcoal text; no deep brown), whatever the app's theme.
    A fenced ```` ```diagram ```` block draws boxes and arrows (syntax at the top of `kit/pdf.js`); the
    internal audit description has two (how the parts fit together, the path of a change).
  - `kit/store.js`: `KitStore.list({ name, localSlot, seed, onChange })` keeps the bookings. When the
    QR code carried a shared store (`#db=<project id>`), **everyone sees the same list** within a few
    seconds; otherwise the list stays on the device. Use `put(record)`, `remove(id)`, `reset()`,
    `items()` and `status()`, and show the "Live" marker when it is shared. Never write the project
    id into the repository.
  - `kit/docx.js`: `KitDocx.build({ title, blocks })` makes a real Word document in the browser
    (headings, links, notes, pictures); `KitDocx.save(blob, name)` shares it on a phone (Word,
    OneNote, Files) or downloads it. Used for "Export my notes".
  - `kit/chat.js`: `KitChat.mount({ appName, knowledge, context, suggestions })` adds the "Ask"
    chat (see "The chat").
- **Inside the HTML file, keep four blocks apart**, in this order:
  1. `<script id="config">`: `var CONFIG = {...}`, everything the users decide (name, colours,
     rules and limits, committees, users, fun touches, sample data).
  2. `<script id="versions">`: `var VERSIONS = [{ version, date, notes: [...] }, ...]`, newest first.
  3. `<script id="core">`: `var Core = (function () {...})()`, the calculations only, pure
     functions with no screen code, so they can be tested in Node.
  4. `<script id="ui">`: the screens.
- Data is kept with `kit/store.js` (shared when set up, otherwise in the browser), named after the
  app, plus `-test` in the test version. Start with the sample data so the app is never empty. Offer "Start again with the
  sample bookings".
- Accessible and calm: real buttons, labels on fields, good contrast, light and dark mode.

## Themes

- **The theme package is part of every build.** `kit/theme.css` holds the **Warm** theme (a white
  page with soft sand cards, deep-brown text, an orange accent) and the kit always offers it.
- **What the roles ask for about the look is the app's own theme**, not a change to Warm: the
  app's base CSS variables, called `own` (for example a cat café), listed in
  `Kit.init({ themes: [{ id: 'own', name: 'Cat café' }] })`. More looks: a block
  `:root[data-theme=<id>] { --accent: …; --bg: …; }` per look, listed the same way.
- **The default** is set on the `<html>` tag: `data-theme="own"` when the roles asked for a look,
  `data-theme="warm"` when they did not. Never set `--accent` or other theme variables from
  JavaScript (it would override every theme).
- The More/About page has a **Theme** card with `Kit.themeButtons()`, so anyone can switch, for
  example to Warm. The choice is kept on the device.
- Every theme uses the same variables: `--accent --accent-soft --on-accent --bg --surface --soft
  --ink --muted --line --ok --tight --late`. Keep the contrast between page and cards low.

## The phone version

People judge the app on their phone first. A cluttered phone screen looks like a weakness of
AI-built apps, not of the design choices, so **the phone version is calm whatever the roles ask
for**. The computer version can show more. Copy the phone screens from `oven/step-4-chat/test`
(`renderRadarPhone`, the one-line booking cards, the More menu, the report as cards).

- **Start page:** the three numbers, at most 3 things that need action (with "See all"), the next
  3 meetings, at most one small chart. At most 3.5 screens long.
- **Cards:** two lines at most: the title and one short line, plus the status. Paths, stages,
  documents and topics go in the detail that opens on tap.
- **Nothing sideways:** no wide tables or charts on a phone; turn them into cards.
- **No long texts:** introductions (`.lead`, `p.intro`) are hidden on phones by the kit; keep any
  other text under 160 characters. Version history: the latest 3, the rest folded away.
- **Filters:** a search box and one "Filter" button; at most 3 controls on show.
- **More** is a menu: one line per page or action, with an icon.
- The kit makes the Ask button and the version link small round icons on phones.
- **Run `node tools/phone-check.mjs` before every push that changes a screen** (it checks the
  test version, else the main one; pass a folder to check another). Fix every problem it lists.
  It runs here, not in the publish workflow.

## The app: the committee booking log

A new version of a committee booking log that today is an Excel table with a report on top.
Easy to log in Excel, hard to see the whole picture. The app logs the bookings **and** shows what
is on its way to the Executive Committee and the Board. Credit the original: "Same data, new view."

- **Reference data:** `data/utopia.json` has the made-up committees, their cadence, breaks, the
  committee paths ("routes"), users, rules and twelve sample bookings. Copy it into `CONFIG`.
- **Committee path:** four levels. The department's own committee first, then up to three levels
  above, up to the Board. Some papers stop at the first level, others go all the way.
- **Default cadence** (use it when the workshop gives none; if they give one, use theirs):

  | Level | Committee | Meets | Pre-read deadline |
  |---|---|---|---|
  | 1 | Finance Department Committee (FDC) | every week, Wednesday | 3 days before |
  | 2 | Group Finance Committee (GFC) | every week, Tuesday | 3 days before |
  | 3 | Executive Committee (ExCo) | every week, Monday | 3 days before |
  | 4 | Board of Directors (Board) | every month, Wednesday of the third week (15th–21st) | 7 days before |

  Meetings are generated from the cadence (`Core.meetingsBetween`), so the calendar never runs
  out. No meetings in `CONFIG.breaks` (Christmas, summer). A committee can list its own dates
  instead (`meetings: [...]`).
- **Rules:** the pre-read deadline is `leadDays` before the meeting. After a meeting, the paper
  needs `reviseDays` (3) before it can go to the next level; the Board asks for 7 (its own
  `reviseDays`). A booking is **too late** if any step
  cannot be reached in time to make the date it is needed by, and the app says at which step it
  breaks. **Tight** = fewer than `tightDays` (7) to spare.
- **Booking fields:** title, owner, route (how far it goes), paper ready from, decision needed by,
  note, **team in charge** (from 1.11: a unit in `CONFIG.org`, the division, five departments and
  their teams; **topics** (up to 3 from
  `CONFIG.topics`). The **Browse** page shows the deliveries by team (org chart), committee, month or topic). From 1.7 also: **stage in the team** (`CONFIG.stages`: draft, team sign-off, released) and
  **document links** (a SharePoint or OneDrive sharing link per version, each with a name and the
  committee it is for). The app keeps only the link; Microsoft 365 decides who may open the file.
  Demo links use the made-up host in `CONFIG.demoLinkHost` and open the made-up text in
  `CONFIG.demoDocTexts`. **My notes**: private notes and pictures per person, each tied to a booking and a meeting (export a
  meeting: the notes from it; export a paper: every version and every note), on the
  device in the demo (at work: each person's own OneDrive). The chat gets the documents the person
  may open and their own notes.

### Input from the eight roles

The audience writes one slide per role and the text is pasted in. Map it like this:

| # | Role | Goes into |
|---|---|---|
| 1 | Name & identity | `CONFIG.app` name, tagline, icon (an emoji) |
| 2 | Look & feel | the app's own theme (`own`, the default) in the CSS variables; Warm stays in the package |
| 3 | Core function | the booking and lead-time calculation in `Core` |
| 4 | Input | the fields, limits in `CONFIG.rules`, a sample booking with their story |
| 5 | Output & charts | the overview (timeline or radar) |
| 6 | Rules & checks | `Core.validate()` (errors stop saving, warnings are shown) and `CONFIG.rules` |
| 7 | Users & roles | `CONFIG.users`, who sees what |
| 8 | Delight | `CONFIG.delight`, a small animation or easter egg |

- **First-build budget (speed matters: the audience is waiting).** The first build has at most
  **three screens**: the start page (what needs action), the booking form and the overview (role
  5). One own theme (see "Themes"), no drawings or animations. Keep the file small: about 50 KB,
  like `oven/step-1-base`. Everything else that was asked for (more screens, role 8's delight,
  extra themes) is **not built yet**: end the reply with a short list "Next, if you like:" with
  one ready-to-paste line per item. Each is then built as its own quick step.
- **Default overview** (when role 5 gives no other design): copy it from `oven/step-1-base`: a
  timeline per committee (named bars from deadline to meeting), a committee radar and a
  days-to-spare chart. Change only what the roles asked for.
- Include **every role's personal touch** so each person can spot theirs in the app: in the first
  build as text, a colour or a setting (a name, a greeting, a rule); role 8's delight comes as
  the first quick step afterwards.
- **A picture as reference** (a sketch, a mock-up or a screenshot of a report): use it as a guide
  for the layout, columns and grouping, with your own judgment on how. Use only the Utopia
  data, never names, numbers or text from the picture, and never its logo or branding. If the
  picture shows anything that looks real (a real organisation, real people, real figures), do not
  copy it and say so in one line.
- **Thin input:** fill the gap with a sensible default from the reference data and say so.
- **Contradictions:** pick the option that works best, and list each choice in one line at the
  end of the reply ("Role 2 asked for dark, role 8 for neon: dark with neon highlights").
- Keep every rule and limit in `CONFIG`, never hard-coded in the screens.

## The live demo: short commands

The presenter types these few words instead of pasting long prompts. Each means exactly this:

- **"Start the demo"**: get ready, so the build is quick when the input arrives. Read this file,
  `data/utopia.json`, the usage notes at the top of each file in `kit/`, `drafts/docs/`, and
  `oven/step-1-base/index.html` for the size and structure of a first build (never copy its name
  or personal touches). Check that you can push. Build and push nothing yet. Answer with one line:
  "Ready for the roles' input." **The next message is the text from the eight roles:** build
  version 1 from it straight away, within the first-build budget, include every personal touch,
  publish it, and end with the address, the "Next, if you like:" list, and one line per choice
  made where the input was thin or contradictory.
- **"Build 2"**: create a test version and build version 2 there; **do not release it**. Version
  2 adds a **Report** page (📊, in the sidebar and on the More page): the committee calendar in the
  layout of the old Excel report, so users see the view they know. One row per paper (title, owner),
  one column per committee (FDC, GFC, ExCo, Board) with the meeting date in each cell, a
  "Submission deadlines" box (each committee's `leadDays`), and the old legend: **red text** = not
  yet booked with that committee (no document linked for it), **blue background** = tentative
  (the paper is still a draft). Upcoming papers only, "Show finished papers too" on request. Copy
  it from `oven/step-4-chat/test/index.html` (`renderReport`). Version
  2 also adds a **More** page with the five documents as PDFs, **open to every user and role** (no
  role filter) (from `drafts/docs/`, see
  "Documents"), the **Ask** chat (the AI assistant and support desk, see "The chat"), and role 8's
  delight from the "Next, if you like" list. End with the test address.
- **"Where are you?"**: one line: what you are doing now and how long it will take.
- **"[Name] has reviewed it. Release it."**: a release (see below).

## Test version and release (once `test/` exists)

- **All changes are made in `test/index.html`, and only there.** It loads `../kit/…`.
- The main version `index.html` changes only on a **release**, when the user asks for it (the
  four-eyes moment: someone has reviewed the test version). Release with `node tools/release.mjs`,
  which runs the tests and copies `test/index.html` to `index.html` (changing `../kit/` to `kit/`)
  and `test/docs/` to `docs/`.
- **A release goes all the way, without asking:** release, commit, push to the working branch,
  then make `main` the same as the working branch and push it (no pull request, no questions).
- Every change in the test version gets a new entry at the top of `VERSIONS`, like `1.1-test.1`,
  `1.1-test.2`, with the date and a one-line note in plain English. Before a release, add the
  released version (`1.1`) at the top, summarising the test versions. The main version shows only
  released versions; the test version shows all, and a yellow "Test version" banner.

## Roles in the app (demo)

A role switch in the app: **case handler** sees less (only their own bookings and what they
need to do), **manager** sees more (everything, all warnings, the full overview). At work,
access would come from the organisation's permissions; here it is a demo switch.

## Tests

- `npm test` runs `node --test tests/*.test.mjs`. The tests load `<script id="config">` and
  `<script id="core">` from `test/index.html` into Node with `vm` (`tests/load-app.mjs`).
- Two kinds: **is the input reasonable** (compared with limits and rules: dates, lengths,
  required fields, order of dates) and **is the output reasonable given the input** (deadlines
  in order, every meeting real, status matches the days to spare, too late flagged at the right
  step).
- Every new rule gets a test. Run `npm test` before every push. If a test fails, fix the cause,
  not the test.

## Documents

- In `test/docs/` (released to `docs/`): `user-manual.md`, `internal-audit.md` (system description
  for internal audit), `risk-function.md` (system description for the risk function),
  `welcome-guide.md` (for new users), `euc-record.md` (the register entry for the EUC inventory:
  every field says where its answer comes from, and most are filled from the app itself; only the
  owner's few are left to confirm. Keep its count "N of M fields" true). Plain Markdown: `#`, `##`, lists, tables, `>` notes.
- The app's Documents page lists them and opens each with `KitPdf.open(...)`. **Everyone sees the
  documents, in any role:** never hide them behind the role switch (the presenter must not have to
  switch to a manager to show them).
- **Start from the drafts (fast).** `drafts/docs/` holds ready drafts of the five documents.
  Copy them with `cp` into `test/docs/`, then edit only what this build needs; do not write the
  documents from scratch:
  1. Fill every `{{…}}` marker (the "About this build" table at the top, the screens table,
     the app name) from `CONFIG` and the roles' input, so a reader sees it is their build.
  2. Check every number and rule in the text against `CONFIG` (deadlines, revise days, tight,
     cadence, breaks, input limits, users) and correct any that differ.
  3. Only where the build **materially** differs from what a section describes (another
     calculation, a screen or control that does not exist, a new rule): rewrite that section,
     and end that document with a note: `> To be complemented: …` (what is still to be
     described). Leave the rest as it is.
- Write for the reader: the manual explains tasks step by step; the audit description covers
  purpose, owner, data, calculations, controls and tests, change management (test version,
  release, version history), access, known limits; the risk description covers what can go wrong,
  impact, controls and residual risk; the welcome guide is friendly and short.

## The chat

- `KitChat.mount(...)` in the app, with `knowledge` (what the app does, its screens, fields and
  rules, in plain English) and `context` (what the user sees right now, including the bookings they may see, so it can answer
  questions about the content too).
- Claude is called directly from the browser with the key from the QR code. Model: Claude
  Sonnet (the stronger model, for the demo; a real app might use a cheaper one), clear answers, only
  about the app and its bookings. A screenshot can be attached. A daily cap per device.
- The chat always shows: **"Utopia sandbox: made-up data only. Never paste anything from work."**
- **The chat is also the support desk.** It takes suggested improvements and problem reports,
  asks at most one follow-up question and logs them (built into `kit/chat.js`). Everyone sees
  them under 💡 in the chat header, can mark them done, and "Copy all" hands them to the build
  chat. Pass `user` to `KitChat.mount` so each suggestion says who sent it.
- **No helper characters.** If the users ask for a paperclip, a mascot or another helper that
  pops up with tips, do not build it: it takes too much attention. The chat's own round
  "💬 Ask" button is the helper. Say so in one line at the end of the reply. (If one exists
  anyway, `launcher` on `KitChat.mount` lets it open the chat.)
- **The key is never written into the repository.** The presenter makes the QR code locally with
  `tools/make-qr.html` (opens offline; nothing is sent anywhere).

## Prepared steps ("one in the oven")

Folders in `oven/` with a ready version of each step. They are also published under
`/oven/<step>/`. Never change them during the meeting.

| Step | What it has |
|---|---|
| `step-0-start` | Empty start: this file, the kit, the reference data, a "coming soon" page |
| `step-1-base` | The base app, one HTML file |
| `step-2-test-demo` | Test version in `test/`, release, roles switch (case handler / manager), tests |
| `step-3-docs` | User manual, internal audit and risk descriptions, welcome guide, as PDF |
| `step-4-chat` | The chat, with screenshots |

To restore one: `tools/restore-step.sh <step>`, then push. It restores only the app's files
(`index.html`, `test/`, `docs/`, `tests/`, `package.json`, `kit/`) and leaves everything else.
After a restore, re-apply the audience's name, colours and personal touches from the conversation
in one change, if they were lost.

**Reset to the start** (before a dry run or the meeting, when asked "reset", "start from zero"):
`tools/reset-to-start.sh <firebase project id>`. It restores `step-0-start`, pushes the branch,
makes `main` the same and pushes it, and empties the shared booking lists (the first phone that
opens the app gets the sample bookings again). Ask for the project id if it was not given; never
write it into a file. Back to the full app afterwards: restore `step-4-chat` and release.

## Files

```
index.html             the app (main version)
test/index.html        the test version (from step 2)
test/docs/, docs/      documents as Markdown (from step 3)
kit/                   shared platform layer: core.js, theme.css, store.js, pdf.js, chat.js, docx.js, qrcode.js
data/utopia.json       made-up reference data
tests/                 npm test
tools/                 phone-check.mjs, release.mjs, restore-step.sh, reset-to-start.sh, make-qr.html, rehearsal-timer.html, presenter.html, simulator.html, firestore.rules
oven/                  the prepared steps, one folder each
drafts/docs/           ready drafts of the five documents, filled in per build
meeting/               presenter material (cheat sheet, role slide template, pre-dry run, sample role input)
OPEN-QUESTIONS.md      questions waiting for an answer
```
