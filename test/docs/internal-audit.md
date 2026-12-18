# System description for internal audit

NextUp: the Finance Department's committee booking log.

> The Bank of Utopia and all data in this app are made up. This description shows what a real description would contain.

## 1. Purpose

NextUp keeps the log of papers going to the department's committee and on to the Group Finance Committee, the Executive Committee and the Board. For each paper it calculates the pre-read deadline and the meeting at every step, and flags papers that will be tight or too late, with the step where they break. It replaces a spreadsheet log with a report on top: same data, new view.

## 2. Ownership and roles

| Role | Who | Responsibility |
|---|---|---|
| Owner | Head of the Finance Department | Owns the app and approves releases |
| Builder | Analyst in the department | Makes changes in the test version |
| Reviewer | A second person in the department | Reviews the test version before release (four eyes) |
| Users | Case handlers and managers | Book and follow up papers |
| Platform | The web hosting service | Publishes the site; does not maintain the app |

## 3. Data

| Data | Source | Kept where |
|---|---|---|
| Bookings: subject, owner, route, ready date, decision date, business area owner, responsible manager, comments, pre-reads sent, change log, notifications | Entered by users | In a shared cloud store when the QR code carries it (everyone sees the same list); otherwise in the browser on each device |
| Committees, cadence, pre-read lead days, time to revise, breaks, routes, rules and limits | Configuration in the app | In the app file, under version control |
| Users and roles | Configuration in the app | In the app file (demo). At work, access would come from the organisation's permissions |
| Theme and the demo role chosen | The user | In the browser on each device |
| Chat key and daily chat count | The QR code; the chat | In the browser on each device. The key is never in the repository |

No customer data. The only personal data is the names of paper owners and managers. A guard in the shared kit refuses certain real names in every text field and in the chat.

## 4. Calculations

1. The plan starts on the later of the ready date and today. Once a pre-read has been sent, it starts from the ready date, so the plan stays stable.
2. At each step the app takes the first meeting whose pre-read deadline (3 days before; 7 days for the Board) is on or after the day the paper is ready for that step.
3. After a meeting the paper is ready for the next level after the time to revise: 3 days, or 7 days before the Board.
4. Meetings come from each committee's cadence (FDC Wednesdays, GFC Tuesdays, ExCo Mondays, the Board on the Wednesday of the third week of the month). No meetings are generated in the breaks.
5. The app also works backwards from the decision date to find the latest workable meeting at each step.
6. Status: **too late** if there is no final meeting or it falls after the decision date; the step where it breaks is the first step whose earliest meeting is later than its latest workable meeting. **Tight** if fewer than 7 days remain between the final meeting and the decision date. **On track** otherwise. **Decided** when every pre-read is marked as sent.

All calculations are pure functions in a separate block of the app (Core), kept apart from the screens.

## 5. Controls in the app

| Control | Type | What it does |
|---|---|---|
| Title length 4 to 120 characters | Stop | Cannot save |
| Decision date after the ready date | Stop | Cannot save |
| Dates at most 30 days back | Stop | Cannot save (unchanged dates on an existing paper are allowed) |
| Owner and route required | Stop | Cannot save |
| Tight, summer break, Friday the 13th, "final" twice | Warning | Shown, saving allowed |
| Case handlers edit only their own papers | Access (demo) | Edit buttons and tick boxes are off for other papers |
| Change log per paper | Trail | Every booking, change, sent pre-read, reassignment and file change is logged with name and date |
| Undo | Recovery | Undoes recent changes in the current session |

## 6. Change management

- All changes are made in the test version first (yellow "Test version" banner, its own data).
- A release copies the test version to the main version, after a reviewer has looked at it.
- Every change gets an entry in the version history, shown on the More page.

| Version | Date | Change |
|---|---|---|
| 1.0 | 17 Dec 2026 | First version, built from the input of eight roles |
| 1.1 | 17 Dec 2026 | The Ask help chat |
| 1.2 | 17 Dec 2026 | The Calm theme |
| 1.3 | 17 Dec 2026 | Calm is the default theme |
| 1.4 | 17 Dec 2026 | Documents: user manual, welcome guide and these system descriptions |
| 1.5 | 17 Dec 2026 | Clipurr opens the Ask chat; suggestions show who sent them |
| 1.6 | 17 Dec 2026 | The paperclip helper removed; the Ask button opens the chat |

## 7. Access

- The app is a public web page; anyone with the address can open it. Bookings are shared only with people whose QR code carries the shared store.
- The role switch is a demo control, not real access control. Anyone can view as a manager.
- The chat works only on devices that received the key through the QR code.

## 8. Tests

Automated tests are not in place yet. The publishing step is ready to run them and to stop publishing if one fails, once they are added. Until then, each change is checked by hand in the test version before release.

## 9. Known limits

- No real access control (demo role switch).
- No automated tests yet.
- Without the shared store, each device keeps its own list.
- Undo covers the current session only.
- The chat's answers come from AI and can be wrong; the chat has a daily cap per device.
- Holidays other than the configured breaks are not in the calendar.
