# System description for the risk function: Gladiator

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

> The Bank of Utopia and all data in this app are made up.

## Summary

Gladiator is a low-risk planning tool. It does not calculate figures used in financial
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
| Wrong meeting calendar (cadence, breaks) | Papers planned for meetings that do not happen | Calendar shown in the app; cadence tested automatically | Low |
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

| | Spreadsheet log | Gladiator |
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
