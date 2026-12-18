# System description for the risk function

NextUp: the Finance Department's committee booking log.

> The Bank of Utopia and all data in this app are made up. This description shows what a real description would contain.

## 1. What the app is for

NextUp shows every paper on its way to the Board, with each pre-read deadline and meeting, and warns when a paper is tight or too late. It supports planning; decisions are still taken by the committees.

## 2. What can go wrong

| Risk | Impact | Controls | Residual risk |
|---|---|---|---|
| A wrong date is entered | A paper misses a committee | Stop rules on dates; live preview shows every deadline before saving; change log | Low |
| The cadence or a break in the configuration is wrong | Deadlines shown are wrong for everyone | Configuration in one place, under version control; test version and four-eyes release | Medium until automated tests are added |
| A calculation error | Wrong status (for example on track instead of too late) | Calculations kept apart in pure functions; checked by hand in the test version | Medium until automated tests are added |
| Someone changes another person's paper | Wrong data, unclear ownership | Case handlers can only edit their own papers; every change is logged | Medium: the role switch is a demo, not real access control |
| Real data is entered in the sandbox | Confidential information leaves the bank | Warnings in the app and the chat; guard against certain real names | Medium: relies on users |
| The chat gives a wrong answer | A user acts on wrong information | The chat sees the same data as the screen; it says answers can be wrong; it answers only about the app | Low to medium |
| The chat key leaks | Costs on the AI account | The key is only on devices, never in the repository; daily cap per device | Low |
| Data lost on a device | Bookings gone for that user | Shared store when set up; Undo; sample data can be restored | Medium without the shared store |
| A change breaks the app for everyone | Nobody can plan | Test version first, release only after review, version history | Low |

## 3. Key controls

1. **Stop rules** on every booking: title 4 to 120 characters, decision after the ready date, dates at most 30 days back, owner and route required.
2. **Warnings** that cannot be missed: too late (with the step where it breaks), tight (fewer than 7 days to spare), summer break.
3. **Four eyes**: test version, review, then release.
4. **Trail**: change log on every paper.

## 4. Planned improvements

- Automated tests of the input rules and of the calculations.
- Real access from the organisation's permissions instead of the demo role switch.
- Public holidays in the calendar.
