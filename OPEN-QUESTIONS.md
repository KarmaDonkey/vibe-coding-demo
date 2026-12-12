# Open questions

Questions waiting for an answer. When one is answered, move it to "Answered" with the answer.

## Open

1. **Shared data.** Each phone keeps its own bookings (the app saves in the browser). At the
   meeting, a booking added on one phone is not seen on the others. Is that fine for the demo,
   with "a shared store needs the platform (for example SharePoint)" as an amber point? Or should
   the demo show shared data?
2. **Start state on `main`.** The meeting session starts from the default branch. Before the
   meeting, `main` must hold the start state (`step-0-start` plus the latest meeting material).
   May it be pushed to `main`?
3. **Time to revise between levels.** The app assumes a paper needs 3 days after a meeting
   before it can go to the next level (`reviseDays`). Is 3 right, or should it be different?

## To check on a real iPhone (rehearsal)

- The home-screen icon carries the chat key into the home-screen app (iPhone keeps a separate
  storage for home-screen apps).
- The icon on the home screen shows the app's emoji.
- "Use it on your computer" → Send… → Mail to yourself, then the link opens with a working chat
  on a computer.

## Answered

- Where the live build starts: from an empty start (`step-0-start`); `step-1-base` is the fallback.
- Publishing: push to any branch publishes, after the tests pass.
- Default cadence: department committee weekly on Wednesday, the next level on Tuesday, the
  next on Monday, the Board monthly on the Wednesday of the third week; pre-reads 3 days before
  (7 for the Board). Used when the workshop gives no cadence.
- A picture of the report as reference: fine as a sketch or made-up mock-up, never a real
  screenshot from work; Claude uses its judgment on the layout, with Utopia data only.
- Prepared steps: kept as folders in `oven/` (pushing git tags is not possible from the
  preparation session).
