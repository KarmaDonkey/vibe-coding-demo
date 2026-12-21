# System description for the risk function: Committee Radar

## About this build

| | |
|---|---|
| App | Committee Radar: Every paper on its way to the Board, at a glance. No VLOOKUP required. |
| Version | 1.1, 20 December 2026 |
| Built by | The team, live, from eight roles' input |
| Screens | This week, Overview, New booking, More |
| Overview | A radar (rings from the department committee in the middle out to the Board), a timeline per committee coloured by status, and what is due this week |
| Rules | Stops: a title under 4 characters, a decision date before the ready date. Warnings: fewer than 7 days to spare ("tight"), a paper that needs a meeting in the summer break, Friday the 13th on its path |
| Users | Ada Lind (case handler), Dev Raman (manager), Ben Okafor, Chloé Martin and Otto Quill (case handlers; Otto books every paper exactly 100 days ahead, "for luck") |
| The team's touches | 1: "No VLOOKUP required" in the tagline. 2: deep blue and orange, like a sailing chart. 3: one tap to see what is due this week. 4: the Utopian Lighthouse Fund example. 5: the radar chart. 6: the Friday the 13th warning. 7: Otto Quill and his 100 days. 8: confetti, a greeting by time of day, and a ship when you type "utopia" |

Committee Radar: the Finance Department's committee booking log.

> The Bank of Utopia and all data in this app are made up.

## Summary

Committee Radar is a low-risk planning tool. It does not calculate figures used in financial
reporting, capital or liquidity. Its risk is operational: a paper reaching a committee too late, or
a decision being taken without the right pre-read. The app reduces that risk compared with the
spreadsheet log it replaces.

## Classification

| Question | Answer |
|---|---|
| Type of tool | End-user developed application (planning) |
| Used for decisions? | Indirectly: planning of papers to committees and the Board |
| Feeds financial reporting or regulatory figures? | No |
| Personal data | Names of paper owners only |
| Criticality | Low to medium |

## What can go wrong

| Risk | Impact | Control in the app | Residual risk |
|---|---|---|---|
| Wrong meeting calendar (cadence, breaks) | Papers planned for meetings that do not happen | Cadence listed in the user manual; tested automatically | Low |
| Wrong deadline calculation | Pre-reads sent too late | Calculations tested; self-check on every plan | Low |
| Wrong input (dates, missing owner) | Misleading plan | Input controls stop saving; warnings for tight and late | Low |
| Unreviewed change goes live | Errors reach all users | Test version, review before release, tests block publishing | Low |
| Key person leaves | App cannot be maintained | Code, history and documentation in one place; manager owns the app | Medium |
| Users see bookings they should not | Confidential topics exposed | Roles: case handlers see their own bookings only | Low (demo switch; at work, real permissions) |
| Someone changes or deletes another person's booking | Wrong plan for everyone | Shared list with a visible "Live" marker; sample data can be restored | Medium in the demo (anyone with the QR code can write); at work, real permissions and a change log |
| The shared store is unavailable | The latest changes are not seen | The app keeps a copy on each device and says when it has no connection | Low |
| Help chat gives a wrong answer | Confusion | Short answers about the app only; labelled as AI; manual available | Low |
| Improvement ideas get lost | The app does not improve | The chat logs every suggestion in a shared list; the owner reviews them | Low |
| Work data typed into the demo | Information leaves the bank | Clear notice in the app and chat: made-up data only; names of real organisations are refused | Low |

### Where each risk is stopped

```diagram
row: Wrong deadline | Pre-reads planned too late ; Unreviewed change | An error reaches every user ; Work data typed in | Information leaves the bank
row: *Tests and self-check | Every calculation tested ; *Test version, four eyes | Tests and a review first ; *Made-up data only | Real names are refused
row: Dates: low | Residual risk ; Changes: low | Residual risk ; Data: low | Residual risk in the demo
arrow: Wrong deadline -> Tests and self-check : stopped by
arrow: Unreviewed change -> Test version, four eyes : stopped by
arrow: Work data typed in -> Made-up data only : stopped by
arrow: Tests and self-check -> Dates: low : leaves
arrow: Test version, four eyes -> Changes: low : leaves
arrow: Made-up data only -> Data: low : leaves
caption: Three of the risks in the table above: the risk, the control that stops it, what is left.
```

## Compared with the spreadsheet log

| | Spreadsheet log | Committee Radar |
|---|---|---|
| Input checks | Few | Every field checked |
| Calculations separate from input | No | Yes |
| Automatic tests | No | Yes, before every release |
| Version history with reasons | No | Yes |
| Four eyes before changes go live | Rarely | Yes |
| Documentation | Rarely up to date | Produced on demand from the app |

## Monitoring

- The self-check in the app shows any plan that fails the output checks.
- The owner reviews the version history at least quarterly.
- Findings are logged and followed up like other end-user tools.
