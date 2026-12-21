# System description for internal audit

Committee Radar: the Finance Department's committee booking log.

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
| Bookings: title, owner, team in charge, topics, how far it goes, ready date, needed-by date, stage in the team, document links (name, committee, address), note | Entered by users | A shared cloud store for everyone with the app's QR code (demo); otherwise in the browser on each device |
| Committees, cadence, pre-read deadlines, breaks | Configuration in the app | In the app file, under version control |
| Organisation: the division, its departments and teams | Configuration in the app | In the app file (demo); at work from the organisation's own register |
| Users and roles | Configuration in the app | In the app file (demo); at work from the organisation's permissions |

No personal data beyond names of paper owners. No customer data.

Documents are not stored in the app. A document link is the address of a file in SharePoint or
OneDrive; opening it is checked by Microsoft 365 against the file's own permissions.

Personal notes (text and small pictures) are kept per person and seen only by that person. Each
note belongs to one booking and one meeting on its path; the meeting is checked when it is saved. In the
demo they stay in the browser on the device; at work they would be kept in each person's own
OneDrive. The help chat receives the asking person's own notes and the contents of the documents
that person may open (in the demo, made-up texts in the configuration). At work the app would
fetch the documents through Microsoft 365, signed in as the person asking, so the chat never sees a
document that person cannot open. Sending confidential papers to an AI service needs approval.

Notes can be exported to a Word document on the person's own device. The document is made in the
browser; nothing is sent anywhere. Once saved, it is the person's own file and follows the
organisation's rules for documents.

Questions to the help chat (Ask) are sent to an AI service together with a short description of
the screen and the bookings the user can see (a case handler only their own), so it can answer
questions about them. All bookings are made up. A screenshot is sent only with the question it is
attached to and is not stored. The chat has a daily limit per device and a spending limit.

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

History: once a paper is **released**, its plan runs from its ready date and meetings before today
count as held (status **Done** when all are held). A paper that is not released is planned from
today, because it cannot make a meeting that has passed. A released paper may be logged with an
older ready date, so that history can be recorded.

## 5. Controls

### Input controls

| Control | Type |
|---|---|
| Title required, 4 to 120 characters | Stops saving |
| Owner required | Stops saving |
| Route must be one of the defined committee paths | Stops saving |
| Topics must come from the list, at most 3 | Stops saving |
| Team in charge must be a unit of the organisation; none chosen gives a warning | Stops saving / Warning |
| Dates must be real dates; needed-by not before ready | Stops saving |
| Ready date at most 30 days in the past; needed-by at most about 18 months ahead | Stops saving |
| Stage must be one of Draft, Team sign-off, Released | Stops saving |
| Document links: at most 6, each with a name (up to 60 characters) and an https:// address (up to 400 characters), for a committee on the paper's path | Stops saving |
| One booking at most 2,800 characters in total | Stops saving |
| Not released, and the first pre-read is due within 3 days | Warning |
| Duplicate title | Warning |
| The plan is tight or too late | Warning, with the reason |
| Names of real organisations | Refused in every field and in the chat |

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

## 8. Access

In the demo, users switch role in the app. At work, access would come from the organisation's
permissions, and the configuration could be kept in a folder that a system administrator looks
after.

## 9. Known limits

- In the demo, the shared bookings sit in a small cloud store that anyone with the QR code can
  change, and writing closes on a set date. At work this would be a store the organisation runs,
  for example a SharePoint list, with real permissions and a log of who changed what.
- Meeting days come from the cadence. Extra or cancelled meetings must be added to the
  configuration.
- The app plans in calendar days, not working days.
- The app does not check that a document link points to the right file or version, or that the
  readers have access to it. The owner of the booking is responsible for the link.
