# EUC record: Committee Radar

## About this build

| | |
|---|---|
| App | Committee Radar: Every paper on its way to the Board, at a glance. No pivot tables were harmed. |
| Version | 1.1-test.1, 21 Dec 2026 |
| Built by | The team, live, from eight roles' input |

Committee Radar: the register entry for an end-user computing (EUC) application.

> The Bank of Utopia and all data in this app are made up. At work, the fields and their wording would follow the bank's own EUC policy: the AI is given the policy and fills it in.

## Summary

```diagram
row: *30 of 34 fields | filled automatically, from the app itself ; 4 for the owner | inventory ID, use, criticality, sign-off ; Every release | the record is updated by the same AI
```

The "Filled from" column says where each answer comes from: the app's settings, its code, its tests or its version history. Nothing is typed in by hand except the owner's 4.

## 1. Identification

| Field | Answer | Filled from |
|---|---|---|
| Name | Committee Radar | App settings |
| Inventory ID | Given when the app is registered in the EUC inventory | Owner to confirm |
| Type | Web app: one HTML file, no installation, runs in the browser | App code |
| Business area | Finance Department | App settings |
| Owner | Head of the Finance Department | App settings |
| Built by | Analyst in the department, with an AI assistant | Version history |
| Reviewer (four eyes) | A second person in the department | Version history |
| Current version | 1.1-test.1, 21 Dec 2026 | Version history |

## 2. Purpose and use

| Field | Answer | Filled from |
|---|---|---|
| Purpose | Plans papers to the committees and the Board, and flags any that will be tight or too late | App settings |
| Users | Case handlers and managers (5 in the demo) | App settings |
| How often it is used | Weekly, around the committee deadlines | Owner to confirm |
| Replaces | A spreadsheet log with a separate report on top | App settings |

## 3. Classification

| Field | Answer | Filled from |
|---|---|---|
| Feeds financial reporting, capital or liquidity figures | No: a planning tool, no figures | App code |
| Personal data | Names of paper owners only; no customer data | App settings |
| Confidentiality | Internal: paper titles can be sensitive | App settings |
| Criticality | Proposed: low to medium (see the risk description) | Owner to confirm |

## 4. Data and interfaces

| Field | Answer | Filled from |
|---|---|---|
| Input | Bookings: title, owner, route, dates, how far it goes, stage in the team, note; document links in the sample data | App code |
| Reference data | Committees, cadence, pre-read deadlines, breaks, organisation | App settings |
| Output | Plans, warnings, the radar and the report; nothing is sent to other systems | App code |
| Interfaces | The shared booking list; document links (opened by Microsoft 365); the Ask chat (an AI service) | App code |
| Where data is kept | A shared store in the demo; at work the organisation's own platform | App code |

## 5. Controls

| Field | Answer | Filled from |
|---|---|---|
| Input controls | Required fields, lengths, real dates, dates in order; errors stop saving | Tests |
| Calculation | Deadlines and meetings calculated in one block, apart from the screens | App code |
| Output controls | Self-check on every plan; too late flagged at the step where it breaks | Tests |
| Access | Roles: case handler and manager (demo switch; at work the organisation's permissions) | App settings |
| Change control | Test version first, tests before publishing, four-eyes release | Version history |
| Backup and restore | Every version is kept; any earlier version can be restored | Version history |

## 6. Testing

| Field | Answer | Filled from |
|---|---|---|
| Automated tests | 55 tests, run before every publish | Tests |
| Last result | All pass (nothing is published otherwise) | Tests |

## 7. Documentation

| Field | Answer | Filled from |
|---|---|---|
| User manual and welcome guide | Present; rewritten with every release | Version history |
| System descriptions (internal audit, risk) | Present; rewritten with every release | Version history |

## 8. Review and sign-off

| Field | Answer | Filled from |
|---|---|---|
| Periodic review | Quarterly: the owner reviews the version history and this record | App settings |
| Next review | 21 Mar 2027 | Version history |
| Owner sign-off | Name and date | Owner to confirm |

## How the record stays up to date

```diagram
row: Change | Made in the test version ; Tests | Must pass ; *Documents | Rewritten by the AI ; EUC record | Updated, owner signs ; Inventory | Always current
arrow: Change -> Tests
arrow: Tests -> Documents
arrow: Documents -> EUC record
arrow: EUC record -> Inventory
caption: Every release updates the record. No yearly catch-up.
```

## Compared with a record written by hand

| | Written by hand | Made with the app |
|---|---|---|
| Who fills it in | The owner, from memory | The AI, from the app itself |
| When it is updated | At the yearly review | With every release |
| Evidence of controls | Screenshots and e-mails | Tests and the version history |
| Effort for the owner | Hours per app | Four answers and a signature |
