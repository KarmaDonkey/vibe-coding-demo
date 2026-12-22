# System description for internal audit: Gladiator

## About this build

| | |
|---|---|
| App | Gladiator: Thumbs up from the Board, or back to the arena. |
| Version | 1.1-test.1, 22 December 2026 |
| Built by | The team, live, from eight roles' input |
| Screens | Start, New paper, Overview, Report, Documents, More/About |
| Overview | A timeline per committee coloured by status (on track, tight, too late), a committee radar from the department committee out to the Board, a list of what is due this week, and a golden star on important topics |
| Rules | Stops: decision date before the ready date, more than 4 known spelling errors, title outside 4–120 characters, ready date more than 30 days back. Warnings: fewer than 7 days to spare ("tight"), a paper that needs a meeting in the summer break, a meeting on a big made-up sports day |
| Users | Ada Lind (case handler: own papers and what to do), Dev Raman (manager: everything and all warnings), Lord Deadline (super user, speaks only in capitals), plus Ben Okafor and Chloé Martin (case handlers) |
| The team's touches | Micael: the arena joke in the tagline. RosaMaria: a sailing-chart grid in deep blue and orange. Jens: one-touch sort by deadline, responsible or committee. Alena: the title colour shows decision (red), discussion (green) or information (blue). Gregori: a golden star on important topics. Mattias: a warning for big sports days. Daniel: Lord Deadline, the super user. Vidmantas: a greeting by time of day, a flying star, a duck easter egg and a smirking rabbit |

Gladiator: the Finance Department's committee booking log.

> The Bank of Utopia and all data in this app are made up. This description shows what a real
> description would contain.

## 1. Purpose

The app keeps the log of papers going to the department's committee and on to the Group Finance
Committee, the Executive Committee and the Board. For each paper it calculates the pre-read
deadline and meeting at every step, and flags papers that will be tight or too late. It replaces a
spreadsheet log with a separate report on top: same data, new view.

### How the parts fit together

```diagram
row: People | Case handlers and managers, on a phone or a computer ; -
row: *The app | One web page: the screens, the rules and the checks ; GitHub | The code, the test version and the full version history
row: Shared list | The bookings, live for everyone ; Ask chat | Claude answers questions about the app ; Documents | SharePoint links, Microsoft 365 decides who opens them
arrow: People -> The app : use
arrow: GitHub -> The app : publishes
arrow: The app -> Shared list : reads and writes
arrow: The app -> Ask chat : asks
arrow: The app -> Documents : opens the link
caption: The data in this demo is made up. At work each part would run on the organisation's own platforms.
```

## 2. Ownership and roles

| Role | Who | Responsibility |
|---|---|---|
| Owner | Head of the Finance Department | Owns the app, approves releases, makes sure the team can maintain it |
| Builder | Analyst in the department | Makes changes in the test version |
| Supporter (reviewer) | A second person in the department | Reviews the test version before release (four eyes) |
| Users | Case handlers and managers | Log and follow up bookings |
| IT | Platform team | Runs the web platform; does not maintain the app |

## 3. Data

| Data | Source | Kept where |
|---|---|---|
| Bookings: title, owner, type (decision, discussion, information), stage, committees it must pass, ready date, needed-by date, important (star), note | Entered by users | A shared cloud store for everyone with the app's QR code (demo); otherwise in the browser on each device |
| Committees, cadence, pre-read deadlines, breaks | Configuration in the app | In the app file, under version control |
| Users and roles | Configuration in the app | In the app file (demo); at work from the organisation's permissions |

No personal data beyond names of paper owners. No customer data.

## 4. Calculations

1. The plan starts on the later of the ready date and today.
2. At each step, the app takes the first meeting whose pre-read deadline (3 days before; 7 days
   for the Board) is on or after the date the paper is ready.
3. After a meeting the paper is ready for the next level 3 days later (7 days before it can go to the
   Board).
4. Working backwards from the needed-by date, the app finds the latest meeting that still works at
   each step.
5. Status: **too late** if the last meeting is after the needed-by date; **tight** if fewer than 7
   days to spare; otherwise **on track**. A late paper is flagged at the first step where the
   earliest possible meeting is after the latest one that works.

The calculations are kept apart from the screens, in one block of the app, so they can be tested
on their own.

## 5. Controls

### Input controls

| Control | Type |
|---|---|
| Title required, 4 to 120 characters | Stops saving |
| Owner required | Stops saving |
| Route must be one of the defined committee paths | Stops saving |
| Dates must be real dates; needed-by not before ready | Stops saving |
| Ready date at most 30 days in the past; needed-by at most about 18 months ahead | Stops saving |
| Duplicate title | Warning |
| The plan is tight or too late | Warning, with the reason |
| Names of real organisations | Refused in every field and in the chat |
- **Spelling:** more than 4 known misspellings (a list in the app settings) in the title and note stops saving; 1 to 4 give a warning.
- **Summer break:** a warning when a paper would need a meeting in the summer break.
- **Sports days:** a warning when a meeting falls on a big made-up sports day in Utopia (listed in the app settings).
- **Proposal:** when a paper is too late, the app proposes the earliest date it can reach its last committee, and the latest ready date that keeps the original date.

### Output controls

A self-check runs on every plan and is shown in the app: every deadline is the right number of days
before a real meeting, the steps come in order with time to revise, and the status matches the days
to spare.

## 6. Tests

Automatic tests run on every change, before anything is published. If one fails, nothing is
published. They cover:

- **Input:** each control above, with accepted and refused examples.
- **Output:** the cadence, the breaks, earliest meetings, the step where a late paper breaks, the
  status thresholds, and that the overview counts add up.
- **Access:** a case handler sees only their own bookings; a manager sees all.
- **Versions:** the main version only ever shows a released version; no keys in the app files.

## 7. Change management

- Every change is made in the **test version** first, with its own version number (for example
  1.1-test.2) and a note in plain English.
- A **release** copies the test version to the main version. It is done only after a supporter has
  reviewed the test version, and only if the tests pass.
- **Version history:** every change is recorded with who, when and why. Any earlier version can
  be restored.
- Special versions (for example for a project) are made as separate side versions and merged back
  only after review.

### The path of a change

```diagram
row: *Test version | Every change starts here, yellow banner ; Tests | Must pass, or nothing is published ; Review | A second person looks (four eyes) ; Release | Copied to the main version ; Main version | What everyone uses
arrow: Test version -> Tests
arrow: Tests -> Review
arrow: Review -> Release
arrow: Release -> Main version
caption: Nothing reaches the main version without passing tests and a review.
```

## 8. AI assistant and support desk

- The **Ask** chat answers questions about the app and the bookings the user may see. It is
  labelled as AI, has a daily cap per device and shows a notice: made-up data only.
- Suggested improvements and problem reports are logged by the chat in a shared list, with who
  sent them and when. The owner reviews them and decides what goes into the next test version.

## 9. Access

In the demo, users switch role in the app. At work, access would come from the organisation's
permissions, and the configuration could be kept in a folder that a system administrator looks
after.

## 10. Known limits

- In the demo, the shared bookings sit in a small cloud store that anyone with the QR code can
  change, and writing closes on a set date. At work this would be a store the organisation runs,
  for example a SharePoint list, with real permissions and a log of who changed what.
- Meeting days come from the cadence. Extra or cancelled meetings must be added to the
  configuration.
- The app plans in calendar days, not working days.
